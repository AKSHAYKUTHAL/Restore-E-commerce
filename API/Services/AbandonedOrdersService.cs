using API.Data;
using API.Entities.OrderAggregate;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>
/// Returns stock held by orders that were never paid. The payment is canceled in Stripe
/// first, so it can't go through after the stock has been released.
/// It sleeps until the oldest unpaid order runs out of time, or until an order is placed,
/// so it doesn't keep the database awake.
/// </summary>
public class AbandonedOrdersService(
    IServiceScopeFactory scopeFactory,
    OrderSignal orderPlaced,
    ILogger<AbandonedOrdersService> logger
) : BackgroundService
{
    private static readonly TimeSpan PaymentWindow = TimeSpan.FromMinutes(30);

    // An order that can't be resolved yet, such as when Stripe can't be reached
    private static readonly TimeSpan RetryAfter = TimeSpan.FromMinutes(5);

    // The same order failing again is tried less often, so it can't keep the database awake
    private static readonly TimeSpan StuckRetryAfter = TimeSpan.FromHours(6);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var wasStuck = false;

        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                TimeSpan? wait;
                try
                {
                    var (nextDue, isStuck) = await ReleaseAbandonedOrders(stoppingToken);
                    wait = WaitFor(nextDue, isStuck, wasStuck);
                    wasStuck = isStuck;
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogError(ex, "Failed to check for abandoned orders");
                    wait = RetryAfter;
                }

                await orderPlaced.Wait(wait, stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The app is shutting down
        }
    }

    // Until the next order runs out of time, or orders that couldn't be released are tried
    // again. Null when no order is waiting for payment
    private static TimeSpan? WaitFor(DateTime? nextDue, bool isStuck, bool wasStuck)
    {
        TimeSpan? wait = nextDue == null ? null : nextDue.Value - DateTime.UtcNow;
        if (isStuck)
        {
            var retry = wasStuck ? StuckRetryAfter : RetryAfter;
            wait = wait == null || retry < wait ? retry : wait;
        }

        return wait;
    }

    /// <summary>
    /// Releases the orders whose time is over. Returns when the time of the next one is
    /// over, and whether some couldn't be released.
    /// </summary>
    private async Task<(DateTime? NextDue, bool IsStuck)> ReleaseAbandonedOrders(CancellationToken cancellationToken)
    {
        List<string> paymentIntentIds;
        var cutoff = DateTime.UtcNow - PaymentWindow;

        using (var scope = scopeFactory.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<StoreContext>();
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

        using (var scope = scopeFactory.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<StoreContext>();
            var pending = context.Orders.Where(x => x.OrderStatus == OrderStatus.Pending);
            var next = await pending
                .Where(x => x.OrderDate >= cutoff)
                .OrderBy(x => x.OrderDate)
                .Select(x => (DateTime?)x.OrderDate)
                .FirstOrDefaultAsync(cancellationToken);
            var isStuck = await pending.AnyAsync(x => x.OrderDate < cutoff, cancellationToken);

            return (next + PaymentWindow, isStuck);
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
