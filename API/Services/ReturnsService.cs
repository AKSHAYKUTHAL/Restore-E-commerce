using API.Data;
using API.DTOs;
using API.Entities;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.Services.Emails;
using API.Services.Notifications;
using Microsoft.EntityFrameworkCore;
using StripeException = Stripe.StripeException;

namespace API.Services;

public static class ReturnRules
{
    // From the day the order arrived. The same number is on the help page
    public const int ReturnDays = 30;

    public static DateTime? ReturnUntil(Order order) =>
        order.OrderStatus == OrderStatus.Delivered && order.DeliveredAt is { } delivered
            ? delivered.AddDays(ReturnDays)
            : null;

    /// <summary>
    /// What items cost, after their share of the order's discount. Delivery is only given back
    /// when the whole order is refunded. Never more than is left to give back.
    /// </summary>
    public static long RefundFor(Order order, IEnumerable<(long Price, int Quantity)> items)
    {
        var value = items.Sum(x => x.Price * x.Quantity);
        var paidShare = order.Subtotal == 0 ? 1 : 1 - (decimal)order.Discount / order.Subtotal;
        var amount = (long)Math.Round(value * paidShare, MidpointRounding.AwayFromZero);
        return Math.Clamp(amount, 0, order.GetTotal() - order.ReturnedAmount);
    }

    public static ReturnDto ToDto(ReturnRequest request, Order order) =>
        new(
            request.Id,
            request.OrderId,
            request.CreatedAt,
            request.Status,
            request.Reason,
            request.Note,
            request.Answer,
            request.DecidedAt,
            request.RefundAmount
                ?? (
                    request.Status == ReturnStatus.Rejected
                        ? 0
                        : RefundFor(order, request.Items.Select(x => (x.OrderItem.Price, x.Quantity)))
                ),
            request.RefundedAt,
            request.StockReturned,
            [
                .. request.Items.Select(x => new ReturnItemDto(
                    x.OrderItemId,
                    x.OrderItem.ItemOrdered.ProductId,
                    x.OrderItem.ItemOrdered.Name,
                    x.OrderItem.ItemOrdered.PictureUrl,
                    x.OrderItem.Price,
                    x.Quantity
                )),
            ]
        );
}

/// <summary>
/// Owns the rules of returns: what can be sent back, and when. Refunds go through Stripe
/// for just the returned items.
/// </summary>
public class ReturnsService(
    StoreContext context,
    PaymentsService payments,
    EmailOutbox emails,
    Notifier notifications,
    ILogger<ReturnsService> logger
)
{
    private const string ChangedElsewhere = "This return was just changed. Please check it";

    /// <summary>The returns of an order, and what can still be sent back.</summary>
    public async Task<OrderReturnsDto?> GetForOrder(int orderId, string buyerEmail)
    {
        var order = await LoadOrder(orderId, buyerEmail);
        if (order == null)
            return null;

        var returnable = Returnable(order);
        var until = ReturnRules.ReturnUntil(order);

        return new OrderReturnsDto(
            [.. order.Returns.OrderByDescending(x => x.Id).Select(x => ReturnRules.ToDto(x, order))],
            until,
            until > DateTime.UtcNow && returnable.Values.Any(x => x > 0),
            returnable
        );
    }

    public async Task<(ReturnDto? Return, string? Error)> Create(
        int orderId,
        string buyerEmail,
        CreateReturnDto input
    )
    {
        var order = await LoadOrder(orderId, buyerEmail);
        if (order == null)
            return (null, "This order doesn't exist");

        if (ReturnRules.ReturnUntil(order) is not { } until)
            return (null, "You can send items back once your order has arrived");

        if (until < DateTime.UtcNow)
            return (null, $"Items can only be sent back within {ReturnRules.ReturnDays} days of delivery");

        var returnable = Returnable(order);
        var wanted = input
            .Items.GroupBy(x => x.OrderItemId)
            .Select(x => new { OrderItemId = x.Key, Quantity = x.Sum(i => i.Quantity) })
            .ToList();

        foreach (var item in wanted)
        {
            if (!returnable.TryGetValue(item.OrderItemId, out var left))
                return (null, "An item isn't part of this order");

            if (item.Quantity > left)
                return (
                    null,
                    left == 0
                        ? "An item was already sent back, or is in another return"
                        : $"You can send back at most {left} of an item"
                );
        }

        var request = new ReturnRequest
        {
            Order = order,
            Reason = input.Reason,
            Note = TrimToNull(input.Note),
            Items =
            [
                .. wanted.Select(x => new ReturnItem
                {
                    OrderItemId = x.OrderItemId,
                    OrderItem = order.OrderItems.First(i => i.Id == x.OrderItemId),
                    Quantity = x.Quantity,
                }),
            ],
        };
        order.Returns.Add(request);

        await emails.ReturnRequested(request, order);
        notifications.ReturnRequested(request, order);
        await context.SaveChangesAsync();

        return (ReturnRules.ToDto(request, order), null);
    }

    /// <summary>Customers can take back a request the shop hasn't decided on.</summary>
    public async Task<string?> Cancel(int orderId, int returnId, string buyerEmail)
    {
        var request = await context.Returns.FirstOrDefaultAsync(x =>
            x.Id == returnId && x.OrderId == orderId && x.Order.BuyerEmail == buyerEmail
        );

        if (request == null)
            return "This return doesn't exist";

        if (request.Status != ReturnStatus.Requested)
            return "We've already looked at this return. Write to us to change it";

        context.Returns.Remove(request);
        return await Save();
    }

    public Task<string?> Approve(int returnId, string? answer) =>
        Decide(
            returnId,
            (request, order) =>
            {
                if (request.Status == ReturnStatus.Approved)
                    return null;

                if (request.Status != ReturnStatus.Requested)
                    return "Only new requests can be approved";

                request.Status = ReturnStatus.Approved;
                request.Answer = TrimToNull(answer);
                request.DecidedAt = DateTime.UtcNow;
                emails.ReturnApproved(request, order);
                notifications.ReturnApproved(request, order);
                return null;
            }
        );

    public Task<string?> Reject(int returnId, string? answer) =>
        Decide(
            returnId,
            (request, order) =>
            {
                if (request.Status is not (ReturnStatus.Requested or ReturnStatus.Approved))
                    return "Only returns that aren't refunded can be refused";

                if (request.RefundAmount != null)
                    return "A refund for this return was started. Try the refund again instead";

                request.Status = ReturnStatus.Rejected;
                request.Answer = TrimToNull(answer);
                request.DecidedAt = DateTime.UtcNow;
                emails.ReturnRejected(request, order);
                notifications.ReturnRejected(request, order);
                return null;
            }
        );

    /// <summary>
    /// Gives back the money for the returned items. The amount is saved before Stripe is
    /// asked, so its event isn't taken for a refund made elsewhere. Trying again is safe.
    /// </summary>
    public async Task<string?> Refund(int returnId, bool returnStock, string changedBy)
    {
        var request = await LoadReturn(returnId);
        if (request == null)
            return "This return doesn't exist";

        var order = request.Order;

        if (request.Status == ReturnStatus.Refunded)
            return "This return is already refunded";

        if (request.Status == ReturnStatus.Rejected)
            return "This return was refused";

        if (order.OrderStatus == OrderStatus.Refunded)
            return "The whole order was refunded already";

        if (order.OrderStatus is OrderStatus.Pending or OrderStatus.PaymentFailed)
            return "This order hasn't been paid";

        var amount = request.RefundAmount;
        if (amount == null)
        {
            amount = ReturnRules.RefundFor(
                order,
                request.Items.Select(x => (x.OrderItem.Price, x.Quantity))
            );
            request.RefundAmount = amount;
            order.ReturnedAmount += amount.Value;

            if (await Save() is { } error)
                return error;
        }

        if (amount > 0)
        {
            try
            {
                await payments.Refund(order.PaymentIntentId, amount, $"return-{request.Id}-{amount}");
            }
            catch (Exception ex)
                when (ex is StripeException or HttpRequestException or TaskCanceledException)
            {
                logger.LogError(ex, "Failed to refund return {ReturnId}", returnId);
                // Nothing was given back, so the amount is no longer on its way
                request.RefundAmount = null;
                order.ReturnedAmount -= amount.Value;
                await Save();

                return ex is StripeException { StripeError.Type: "invalid_request_error" } stripe
                    ? $"Stripe refused the refund: {stripe.StripeError.Message}"
                    : "The refund didn't go through. Trying again is safe.";
            }
        }

        request.Status = ReturnStatus.Refunded;
        request.RefundedAt = DateTime.UtcNow;
        request.DecidedAt ??= request.RefundedAt;

        if (returnStock)
            await PutBack(request, order, changedBy);

        emails.ReturnRefunded(request, order);
        notifications.ReturnRefunded(request, order);

        for (var attempt = 1; attempt <= 3; attempt++)
        {
            try
            {
                await context.SaveChangesAsync();
                return null;
            }
            catch (DbUpdateConcurrencyException ex)
            {
                // A sale changed a product at the same time. The money is back already, so
                // only the stock is counted again
                foreach (var entry in ex.Entries.Where(x => x.Entity is Product))
                    await entry.ReloadAsync();
                foreach (var entry in context.ChangeTracker.Entries<StockChange>().ToList())
                    if (entry.State == EntityState.Added)
                        entry.State = EntityState.Detached;

                request.StockReturned = false;
                if (returnStock)
                    await PutBack(request, order, changedBy);
            }
        }

        return "The money was refunded, but the return couldn't be saved. Please try again";
    }

    private async Task PutBack(ReturnRequest request, Order order, string changedBy)
    {
        foreach (var item in request.Items)
        {
            // The product may have been deleted since
            var product = await context.Products.FindAsync(item.OrderItem.ItemOrdered.ProductId);

            if (product != null)
                product.QuantityInStock += item.Quantity;
        }

        context.RecordStockChanges(order, StockReason.Returned, changedBy);
        request.StockReturned = true;
    }

    private async Task<string?> Decide(int returnId, Func<ReturnRequest, Order, string?> change)
    {
        var request = await LoadReturn(returnId);
        if (request == null)
            return "This return doesn't exist";

        return change(request, request.Order) ?? await Save();
    }

    private async Task<string?> Save()
    {
        try
        {
            await context.SaveChangesAsync();
            return null;
        }
        catch (DbUpdateConcurrencyException)
        {
            context.ChangeTracker.Clear();
            return ChangedElsewhere;
        }
    }

    private Task<ReturnRequest?> LoadReturn(int returnId) =>
        context
            .Returns.Include(x => x.Order)
            .Include(x => x.Items)
            .ThenInclude(x => x.OrderItem)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == returnId);

    private Task<Order?> LoadOrder(int orderId, string buyerEmail) =>
        context
            .Orders.Include(x => x.OrderItems)
            .Include(x => x.Returns)
            .ThenInclude(x => x.Items)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == orderId && x.BuyerEmail == buyerEmail);

    // Each item once: refused returns don't count
    private static Dictionary<int, int> Returnable(Order order)
    {
        var taken = order
            .Returns.Where(x => x.Status != ReturnStatus.Rejected)
            .SelectMany(x => x.Items)
            .GroupBy(x => x.OrderItemId)
            .ToDictionary(x => x.Key, x => x.Sum(i => i.Quantity));

        return order.OrderItems.ToDictionary(
            x => x.Id,
            x => Math.Max(0, x.Quantity - taken.GetValueOrDefault(x.Id))
        );
    }

    private static string? TrimToNull(string? text) =>
        string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
