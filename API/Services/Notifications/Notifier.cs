using API.Data;
using API.Entities;
using API.Entities.OrderAggregate;
using API.Services.Emails;
using Microsoft.EntityFrameworkCore;
using static API.Services.Emails.EmailLayout;
using static API.Services.Notifications.NotificationKinds;

namespace API.Services.Notifications;

/// <summary>
/// Writes the notifications of the bell. They are added to the context, so they are saved
/// with the change that caused them. NotificationInterceptor then finds who they are for,
/// and sends them to their open pages.
/// </summary>
public class Notifier(StoreContext context)
{
    public void OrderConfirmed(Order order) =>
        ForCustomer(
            order,
            NotificationKinds.OrderConfirmed,
            $"Order #{order.Id} is confirmed",
            $"We've received your payment of {Money(order.GetTotal())}.",
            $"/orders/{order.Id}"
        );

    public void PaymentFailed(Order order) =>
        ForCustomer(
            order,
            NotificationKinds.PaymentFailed,
            $"Payment for order #{order.Id} didn't go through",
            "Nothing was charged. Your cart is saved, so you can try again.",
            "/checkout"
        );

    public void OrderShipped(Order order)
    {
        var tracking = string.Join(
            " ",
            new[] { order.Carrier, order.TrackingNumber }.Where(x => !string.IsNullOrEmpty(x))
        );
        ForCustomer(
            order,
            NotificationKinds.OrderShipped,
            $"Order #{order.Id} is on its way",
            tracking == "" ? "It has left our warehouse." : $"Tracking: {tracking}",
            $"/orders/{order.Id}"
        );
    }

    public void OrderDelivered(Order order) =>
        ForCustomer(
            order,
            NotificationKinds.OrderDelivered,
            $"Order #{order.Id} has arrived",
            "We hope you enjoy your new gear. You can now review what you bought.",
            $"/orders/{order.Id}"
        );

    public void OrderRefunded(Order order) =>
        ForCustomer(
            order,
            NotificationKinds.OrderRefunded,
            $"We've refunded order #{order.Id}",
            $"{Money(order.GetTotal() - order.ReturnedAmount)} is on its way back to your card. It can take 5 to 10 days.",
            $"/orders/{order.Id}"
        );

    public void PasswordChanged(User user) =>
        context.Notifications.Add(
            new Notification
            {
                ForEmail = user.Email,
                Kind = NotificationKinds.PasswordChanged,
                Title = "Your password was changed",
                Text = "Wasn't you? Choose a new one on your account page right away.",
                Link = "/account",
            }
        );

    /// <summary>For the shop: an order was paid, or needs checking first.</summary>
    public void NewOrder(Order order)
    {
        var isMismatch = order.OrderStatus == OrderStatus.PaymentMismatch;
        var items = order.OrderItems.Sum(x => x.Quantity);
        ForAdmins(
            isMismatch ? CheckPayment : NotificationKinds.NewOrder,
            isMismatch
                ? $"Check order #{order.Id}"
                : $"New order #{order.Id}: {Money(order.GetTotal())}",
            isMismatch
                ? "The amount paid doesn't match the total. Look it up in Stripe before you ship it."
                : $"{order.ShippingAddress.Name} paid for {items} {(items == 1 ? "item" : "items")}.",
            $"/admin/orders/{order.Id}",
            order.Id
        );
    }

    public void FailedPayment(Order order) =>
        ForAdmins(
            NotificationKinds.FailedPayment,
            $"A payment failed for order #{order.Id}",
            $"{order.BuyerEmail} can try again. Its items are back in stock until then.",
            $"/admin/orders/{order.Id}",
            order.Id,
            $"#{order.Id}"
        );

    public void OrderReleased(Order order) =>
        ForAdmins(
            NotificationKinds.OrderReleased,
            $"Order #{order.Id} wasn't paid in time",
            "It was released, and its items are back in stock.",
            $"/admin/orders/{order.Id}",
            order.Id,
            $"#{order.Id}"
        );

    public void EmailFailed(EmailMessage email) =>
        ForAdmins(
            NotificationKinds.EmailFailed,
            "An email couldn't be sent",
            $"\"{email.Subject}\" to {email.To}. It was tried {EmailSender.MaxAttempts} times.",
            "/admin/emails?state=Failed",
            email.OrderId,
            email.To
        );

    public void NewReview(Review review, string productName) =>
        ForAdmins(
            NotificationKinds.NewReview,
            $"New {review.Rating}-star review of {productName}",
            Shorten(review.Title ?? review.Text) is { } words
                ? $"{review.Name}: \"{words}\""
                : $"By {review.Name}, without words.",
            "/admin/reviews",
            null,
            productName
        );

    /// <summary>For the writer of the review, who needs its product and user loaded.</summary>
    public void ReviewReply(Review review) =>
        context.Notifications.Add(
            new Notification
            {
                ForEmail = review.User.Email,
                Kind = NotificationKinds.ReviewReply,
                Title = $"The shop replied to your review of {review.Product.Name}",
                Text = Shorten(review.Reply),
                Link = $"/catalog/{review.ProductId}#reviews",
            }
        );

    /// <summary>For the shop: a customer wants to send items back.</summary>
    public void ReturnRequested(ReturnRequest request, Order order)
    {
        var items = request.Items.Sum(x => x.Quantity);
        ForAdmins(
            NotificationKinds.ReturnRequested,
            $"Return request for order #{order.Id}",
            $"{order.ShippingAddress.Name} wants to send back {items} {(items == 1 ? "item" : "items")}: {ReturnReasons.Label(request.Reason)}.",
            $"/admin/returns?search={order.Id}",
            order.Id,
            $"#{order.Id}"
        );
    }

    public void ReturnApproved(ReturnRequest request, Order order) =>
        ForCustomer(
            order,
            ReturnUpdate,
            $"Your return for order #{order.Id} is approved",
            Shorten(request.Answer) ?? "Send the items back to us. We'll refund you once they arrive.",
            $"/orders/{order.Id}#returns"
        );

    public void ReturnRejected(ReturnRequest request, Order order) =>
        ForCustomer(
            order,
            ReturnUpdate,
            $"We can't accept your return for order #{order.Id}",
            Shorten(request.Answer) ?? "Open your order to see why.",
            $"/orders/{order.Id}#returns"
        );

    public void ReturnRefunded(ReturnRequest request, Order order) =>
        ForCustomer(
            order,
            ReturnUpdate,
            $"We've refunded your return for order #{order.Id}",
            $"{Money(request.RefundAmount ?? 0)} is on its way back to your card. It can take 5 to 10 days.",
            $"/orders/{order.Id}#returns"
        );

    private static string? Shorten(string? text) =>
        text == null ? null
        : text.Length <= 140 ? text
        : text[..137].TrimEnd() + "...";

    /// <summary>The customer has paid after all, so an earlier failure no longer matters.</summary>
    public Task ForgetFailedPayment(Order order) =>
        context
            .Notifications.Where(x =>
                x.OrderId == order.Id
                && x.Kind == NotificationKinds.PaymentFailed
                && x.ReadAt == null
            )
            .ExecuteUpdateAsync(x => x.SetProperty(n => n.ReadAt, DateTime.UtcNow));

    // A sale brought the stock down. Made by NotificationInterceptor, which sees every change
    public static Notification LowStock(Product product) =>
        new()
        {
            ForAdmins = true,
            Kind = NotificationKinds.LowStock,
            Title = $"{product.Name} is low on stock",
            Text = $"{product.QuantityInStock} left. Time to reorder.",
            Link = "/admin/products?view=Low",
            Items = product.Name,
        };

    // For a customer who asked to hear about it. Made by NotificationInterceptor too
    public static Notification BackInStock(Product product, string email) =>
        new()
        {
            ForEmail = email,
            Kind = NotificationKinds.BackInStock,
            Title = $"{product.Name} is back in stock",
            Text = "You asked us to tell you. Get it before it sells out again.",
            Link = $"/catalog/{product.Id}",
            Items = product.Name,
        };

    public static Notification OutOfStock(Product product) =>
        new()
        {
            ForAdmins = true,
            Kind = NotificationKinds.OutOfStock,
            Title = $"{product.Name} is out of stock",
            Text = "Customers can't buy it until you add stock.",
            Link = "/admin/products?view=Out",
            Items = product.Name,
        };

    private void ForCustomer(Order order, string kind, string title, string text, string link) =>
        context.Notifications.Add(
            new Notification
            {
                ForEmail = order.BuyerEmail,
                Kind = kind,
                Title = title,
                Text = text,
                Link = link,
                OrderId = order.Id,
            }
        );

    // The item is the name it has in a group of the same kind
    private void ForAdmins(
        string kind,
        string title,
        string text,
        string link,
        int? orderId,
        string? item = null
    ) =>
        context.Notifications.Add(
            new Notification
            {
                ForAdmins = true,
                Kind = kind,
                Title = title,
                Text = text,
                Link = link,
                OrderId = orderId,
                Items = item,
            }
        );
}
