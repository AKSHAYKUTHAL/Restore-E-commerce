using API.Data;
using API.Entities.OrderAggregate;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>
/// Returns stock held by orders that were never paid. The payment is canceled in Stripe
/// first, so it can't go through after the stock has been released.
/// </summary>
public class AbandonedOrdersService(
    IServiceScopeFactory scopeFactory,
    ILogger<AbandonedOrdersService> logger
) : BackgroundService
{
    private static readonly TimeSpan CheckInterval = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan PaymentWindow = TimeSpan.FromMinutes(30);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(CheckInterval);

        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ReleaseAbandonedOrders(stoppingToken);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogError(ex, "Failed to check for abandoned orders");
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The app is shutting down
        }
    }

    private async Task ReleaseAbandonedOrders(CancellationToken cancellationToken)
    {
        List<string> paymentIntentIds;

        using (var scope = scopeFactory.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<StoreContext>();
            var cutoff = DateTime.UtcNow - PaymentWindow;

            paymentIntentIds = await context
                .Orders.Where(x => x.OrderStatus == OrderStatus.Pending && x.OrderDate < cutoff)
                .Select(x => x.PaymentIntentId)
                .ToListAsync(cancellationToken);
        }

        foreach (var paymentIntentId in paymentIntentIds)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                // A scope per order keeps one failure from affecting the others
                using var scope = scopeFactory.CreateScope();
                await ResolveOrder(scope.ServiceProvider, paymentIntentId);
            }
            catch (Exception ex)
            {
                logger.LogError(
                    ex,
                    "Failed to release order for {PaymentIntentId}",
                    paymentIntentId
                );
            }
        }
    }

    private static async Task ResolveOrder(IServiceProvider services, string paymentIntentId)
    {
        var ordersService = services.GetRequiredService<OrdersService>();
        var intent = await services
            .GetRequiredService<PaymentsService>()
            .CancelUnlessPaid(paymentIntentId);

        if (intent.Status == "succeeded")
            await ordersService.MarkPaymentSucceeded(intent.Id, intent.Amount);
        else if (intent.Status == "canceled")
            await ordersService.MarkPaymentFailed(intent.Id, intentCanceled: true);
    }
}
