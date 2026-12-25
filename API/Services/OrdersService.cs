using API.Data;
using API.DTOs;
using API.Entities;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.Services.Emails;
using API.Services.Notifications;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

public record PlaceOrderResult(Order? Order, string? Error);

/// <summary>
/// Owns the order status and stock rules. An order holds stock in every status except
/// PaymentFailed, so stock only moves when an order enters or leaves that status. After a
/// refund the admin decides, and StockReturned remembers it.
/// </summary>
public class OrdersService(
    StoreContext context,
    EmailOutbox emails,
    Notifier notifications,
    OrderSignal orderPlaced,
    ILogger<OrdersService> logger
)
{
    private const int MaxAttempts = 3;

    public async Task<PlaceOrderResult> PlaceOrder(
        string? cartId,
        string buyerEmail,
        CreateOrderDto orderDto
    )
    {
        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                return await TryPlaceOrder(cartId, buyerEmail, orderDto);
            }
            catch (DbUpdateConcurrencyException)
            {
                // Another request changed the same product: start again from fresh stock levels
                context.ChangeTracker.Clear();
            }
        }

        return new(null, "These items are in high demand right now. Please try again");
    }

    public async Task MarkPaymentSucceeded(string paymentIntentId, long amountPaid)
    {
        var order =
            await GetOrder(paymentIntentId)
            ?? throw new InvalidOperationException($"No order for payment {paymentIntentId}");

        // Stripe can deliver the same event more than once
        if (IsPaid(order))
            return;

        // A late failure event released the stock, but the customer has now paid
        if (order.OrderStatus == OrderStatus.PaymentFailed)
        {
            await TakeStockForPaidOrder(order);
            context.RecordStockChanges(order, StockReason.Order);
        }

        order.OrderStatus =
            order.GetTotal() == amountPaid
                ? OrderStatus.PaymentReceived
                : OrderStatus.PaymentMismatch;

        // A payment that doesn't match is checked first, so the customer hears nothing yet
        if (order.OrderStatus == OrderStatus.PaymentReceived)
        {
            emails.OrderConfirmed(order);
            notifications.OrderConfirmed(order);
        }
        await emails.NewOrder(order);
        notifications.NewOrder(order);
        await notifications.ForgetFailedPayment(order);

        var cart = await context.Carts.FirstOrDefaultAsync(x =>
            x.PaymentIntentId == paymentIntentId
        );

        if (cart != null)
            context.Carts.Remove(cart);

        await context.SaveChangesAsync();
    }

    public async Task MarkPaymentFailed(string paymentIntentId, bool intentCanceled = false)
    {
        if (intentCanceled)
        {
            // A canceled intent can't be reused, so the next checkout must create a new one
            var cart = await context.Carts.FirstOrDefaultAsync(x =>
                x.PaymentIntentId == paymentIntentId
            );

            if (cart != null)
            {
                cart.PaymentIntentId = null;
                cart.ClientSecret = null;
            }
        }

        var order = await GetOrder(paymentIntentId);

        if (order?.OrderStatus == OrderStatus.Pending)
        {
            await ReleaseStock(order);
            context.RecordStockChanges(order, StockReason.OrderNotPaid);
            order.OrderStatus = OrderStatus.PaymentFailed;

            // A canceled payment can't be tried again: it ran out of time, or the shop
            // canceled it
            if (intentCanceled)
                notifications.OrderReleased(order);
            else
            {
                notifications.PaymentFailed(order);
                notifications.FailedPayment(order);
            }
        }

        await context.SaveChangesAsync();
    }

    /// <summary>Marks a paid order as shipped, or corrects its tracking details.</summary>
    public Task<string?> Ship(int orderId, string? carrier, string? trackingNumber) =>
        ChangeOrder(
            orderId,
            order =>
            {
                if (order.OrderStatus is not (OrderStatus.PaymentReceived or OrderStatus.Shipped or OrderStatus.Delivered))
                    return Task.FromResult<string?>("Only paid orders can be shipped");

                // Before the email, which tells the customer how to follow it
                order.Carrier = TrimToNull(carrier);
                order.TrackingNumber = TrimToNull(trackingNumber);

                if (order.OrderStatus == OrderStatus.PaymentReceived)
                {
                    order.OrderStatus = OrderStatus.Shipped;
                    order.ShippedAt = DateTime.UtcNow;
                    emails.OrderShipped(order);
                    notifications.OrderShipped(order);
                }

                return NoError;
            }
        );

    public Task<string?> MarkDelivered(int orderId) =>
        ChangeOrder(
            orderId,
            order =>
            {
                if (order.OrderStatus == OrderStatus.Delivered)
                    return NoError;

                if (order.OrderStatus != OrderStatus.Shipped)
                    return Task.FromResult<string?>("Only shipped orders can be delivered");

                order.OrderStatus = OrderStatus.Delivered;
                order.DeliveredAt = DateTime.UtcNow;
                emails.OrderDelivered(order);
                notifications.OrderDelivered(order);
                return NoError;
            }
        );

    /// <summary>
    /// Takes back a status that was set by mistake. The status the admin saw is needed, so
    /// a double click doesn't go back two steps.
    /// </summary>
    public Task<string?> UndoStatus(int orderId, OrderStatus shown) =>
        ChangeOrder(
            orderId,
            order =>
            {
                if (order.OrderStatus != shown)
                    return Task.FromResult<string?>("This order was just changed. Please check it");

                switch (shown)
                {
                    case OrderStatus.Delivered:
                        order.OrderStatus = OrderStatus.Shipped;
                        order.DeliveredAt = null;
                        return NoError;
                    case OrderStatus.Shipped:
                        order.OrderStatus = OrderStatus.PaymentReceived;
                        order.ShippedAt = null;
                        order.Carrier = null;
                        order.TrackingNumber = null;
                        return NoError;
                    default:
                        return Task.FromResult<string?>("This status can't be undone");
                }
            }
        );

    /// <summary>Only call this once the money has been given back.</summary>
    public Task<string?> MarkRefunded(
        int orderId,
        bool returnStock,
        string? changedBy = null
    ) =>
        ChangeOrder(
            orderId,
            async order =>
            {
                if (order.OrderStatus != OrderStatus.Refunded)
                {
                    // A failed payment already released the stock
                    order.StockReturned = order.OrderStatus == OrderStatus.PaymentFailed;
                    // Only orders that were paid have money to give back
                    if (order.OrderStatus != OrderStatus.PaymentFailed)
                    {
                        emails.OrderRefunded(order);
                        notifications.OrderRefunded(order);
                    }
                    order.OrderStatus = OrderStatus.Refunded;
                    order.RefundedAt = DateTime.UtcNow;
                }

                if (returnStock)
                    await ReturnStockOnce(order, changedBy);

                return null;
            }
        );

    /// <summary>
    /// For refunds Stripe tells us about, including ones made in its dashboard. Those don't
    /// say whether the items came back, so the stock is left to the admin.
    /// </summary>
    /// <param name="amountRefunded">All that Stripe gave back for the payment so far</param>
    public async Task MarkRefunded(string paymentIntentId, long amountRefunded)
    {
        var order = await context
            .Orders.Where(x => x.PaymentIntentId == paymentIntentId)
            .Select(x => new { x.Id, x.ReturnedAmount })
            .FirstOrDefaultAsync();

        // Refunds of returned items: the returns already know about them
        if (order == null || (order.ReturnedAmount > 0 && amountRefunded <= order.ReturnedAmount))
            return;

        if (await MarkRefunded(order.Id, returnStock: false) is { } error)
            throw new InvalidOperationException(error);
    }

    /// <summary>Puts the items of a refunded order back, for example once a parcel returns.</summary>
    public Task<string?> ReturnStock(int orderId, string changedBy) =>
        ChangeOrder(
            orderId,
            async order =>
            {
                if (order.OrderStatus != OrderStatus.Refunded)
                    return "Only items of refunded orders can be put back";

                await ReturnStockOnce(order, changedBy);
                return null;
            }
        );

    private static Task<string?> NoError => Task.FromResult<string?>(null);

    private static string? TrimToNull(string? text) =>
        string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    private static bool IsPaid(Order order) =>
        order.OrderStatus is not (OrderStatus.Pending or OrderStatus.PaymentFailed);

    private async Task ReturnStockOnce(Order order, string? changedBy)
    {
        if (order.StockReturned)
            return;

        // Returned items that were put back already
        var putBack = await context
            .Returns.Where(x => x.OrderId == order.Id && x.StockReturned)
            .SelectMany(x => x.Items)
            .GroupBy(x => x.OrderItemId)
            .Select(x => new { OrderItemId = x.Key, Quantity = x.Sum(i => i.Quantity) })
            .ToDictionaryAsync(x => x.OrderItemId, x => x.Quantity);

        await ReleaseStock(order, putBack);
        context.RecordStockChanges(order, StockReason.OrderRefunded, changedBy);
        order.StockReturned = true;
    }

    // Returns an error for the admin, or null when it worked
    private async Task<string?> ChangeOrder(int orderId, Func<Order, Task<string?>> change)
    {
        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            var order = await context
                .Orders.Include(x => x.OrderItems)
                .FirstOrDefaultAsync(x => x.Id == orderId);

            if (order == null)
                return "This order doesn't exist";

            if (await change(order) is { } error)
                return error;

            try
            {
                await context.SaveChangesAsync();
                return null;
            }
            catch (DbUpdateConcurrencyException)
            {
                // The order or its stock changed at the same time: decide again from fresh data
                context.ChangeTracker.Clear();
            }
        }

        return "This order is being changed elsewhere. Please try again";
    }

    private async Task<PlaceOrderResult> TryPlaceOrder(
        string? cartId,
        string buyerEmail,
        CreateOrderDto orderDto
    )
    {
        var cart = await context.Carts.GetCartWithItems(cartId);

        if (cart == null || cart.Items.Count == 0)
            return new(null, "Cart is empty or not found");

        if (string.IsNullOrEmpty(cart.PaymentIntentId))
            return new(null, "Your checkout session has expired. Please refresh the page");

        var order = await GetOrder(cart.PaymentIntentId);

        if (order != null && IsPaid(order))
            return new(null, "This order has already been paid");

        // Retrying an unpaid order: give back what it holds before reserving again
        if (order?.OrderStatus == OrderStatus.Pending)
            await ReleaseStock(order);

        // One moment for the whole order: a sale can end while it is placed
        var now = DateTime.UtcNow;
        var shortages = cart
            .Items.Where(x =>
                !x.Product.IsInShop(now) || x.Product.QuantityInStock < x.Quantity
            )
            .Select(x => DescribeShortage(x.Product, now))
            .ToList();

        if (shortages.Count > 0)
        {
            // Nothing has been saved, so drop the in-memory stock changes
            context.ChangeTracker.Clear();
            return new(null, string.Join(" ", shortages));
        }

        var items = cart.Items.Select(x => CreateOrderItem(x, now)).ToList();
        var subtotal = items.Sum(x => x.Price * x.Quantity);
        var discount = DiscountService.CalculateDiscount(cart.Coupon, subtotal);
        var deliveryFee = CalculateDeliveryFee(subtotal);

        // For example a price change, or a sale that ended. Never charge for something the
        // customer hasn't seen
        if (!MatchesWhatWasShown(orderDto, items, subtotal + deliveryFee - discount))
        {
            context.ChangeTracker.Clear();
            return new(null, "Your order has changed. Please check it before paying.");
        }

        // Someone else may have just taken the last use
        var voucher = discount > 0 ? cart.Coupon : null;

        if (
            voucher is { PromotionCodeId: not null, MaxRedemptions: not null }
            && await DiscountService.CountUses(
                context,
                voucher.PromotionCodeId,
                cart.PaymentIntentId
            ) >= voucher.MaxRedemptions
        )
        {
            context.ChangeTracker.Clear();
            return new(
                null,
                $"Voucher {voucher.PromotionCode} has just been used up. Please remove it and check the new total."
            );
        }

        foreach (var item in cart.Items)
            item.Product.QuantityInStock -= item.Quantity;

        if (order == null)
        {
            order = new Order
            {
                BuyerEmail = buyerEmail,
                ShippingAddress = orderDto.ShippingAddress,
                PaymentSummary = orderDto.PaymentSummary,
                PaymentIntentId = cart.PaymentIntentId,
            };
            context.Orders.Add(order);
        }
        else
        {
            context.RemoveRange(order.OrderItems);
            order.ShippingAddress = orderDto.ShippingAddress;
            order.PaymentSummary = orderDto.PaymentSummary;
            order.OrderStatus = OrderStatus.Pending;
            // Restarts the time allowed for payment
            order.OrderDate = DateTime.UtcNow;
        }

        order.OrderItems = items;
        order.Subtotal = subtotal;
        order.DeliveryFee = deliveryFee;
        order.Discount = discount;
        order.PromotionCode = voucher?.PromotionCode;
        order.PromotionCodeId = voucher?.PromotionCodeId;

        context.RecordStockChanges(order, StockReason.Order);

        await context.SaveChangesAsync();

        // Its stock is released if it isn't paid in time
        orderPlaced.Wake();

        return new(order, null);
    }

    private Task<Order?> GetOrder(string paymentIntentId) =>
        context
            .Orders.Include(x => x.OrderItems)
            .FirstOrDefaultAsync(x => x.PaymentIntentId == paymentIntentId);

    private async Task ReleaseStock(Order order, Dictionary<int, int>? putBack = null)
    {
        foreach (var item in order.OrderItems)
        {
            var quantity = item.Quantity - (putBack?.GetValueOrDefault(item.Id) ?? 0);
            if (quantity <= 0)
                continue;

            // The product may have been deleted since the order was placed
            var product = await context.Products.FindAsync(item.ItemOrdered.ProductId);

            if (product != null)
                product.QuantityInStock += quantity;
        }
    }

    private async Task TakeStockForPaidOrder(Order order)
    {
        foreach (var item in order.OrderItems)
        {
            var product = await context.Products.FindAsync(item.ItemOrdered.ProductId);

            if (product == null)
                continue;

            // Payment is already taken, so record the sale even if it oversells
            product.QuantityInStock -= item.Quantity;

            if (product.QuantityInStock < 0)
                logger.LogWarning(
                    "Product {ProductId} is oversold by order {OrderId}",
                    product.Id,
                    order.Id
                );
        }
    }

    private static bool MatchesWhatWasShown(
        CreateOrderDto shown,
        List<OrderItem> items,
        long total
    )
    {
        if (shown.ExpectedTotal is { } expectedTotal && expectedTotal != total)
            return false;

        return shown.ExpectedItems == null
            || shown
                .ExpectedItems.ToHashSet()
                .SetEquals(
                    items.Select(x => new ExpectedItemDto(
                        x.ItemOrdered.ProductId,
                        x.Quantity,
                        x.Price
                    ))
                );
    }

    private static string DescribeShortage(Product product, DateTime now)
    {
        if (!product.IsInShop(now))
            return $"{product.Name} is no longer available.";

        return product.QuantityInStock <= 0
            ? $"{product.Name} is out of stock."
            : $"We only have {product.QuantityInStock} of {product.Name}.";
    }

    private static long CalculateDeliveryFee(long subtotal) => subtotal > 10000 ? 0 : 500;

    private static OrderItem CreateOrderItem(CartItem item, DateTime now) =>
        new()
        {
            ItemOrdered = new ProductItemOrdered
            {
                ProductId = item.ProductId,
                PictureUrl = item.Product.PictureUrl,
                Name = item.Product.Name,
            },
            Price = item.Product.GetPrice(now),
            CostPrice = item.Product.CostPrice,
            Quantity = item.Quantity,
        };
}
