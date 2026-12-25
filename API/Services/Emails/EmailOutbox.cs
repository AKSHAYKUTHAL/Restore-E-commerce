using System.Text;
using API.Data;
using API.Entities;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.RequestHelpers;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using static API.Services.Emails.EmailLayout;

namespace API.Services.Emails;

/// <summary>
/// Writes the emails of the shop. They are added to the context, so they are saved with
/// the change that caused them, or not at all. EmailSender sends them afterwards.
/// </summary>
public class EmailOutbox(
    StoreContext context,
    IOptions<EmailSettings> settings,
    IHttpContextAccessor http,
    EmailSignal emailSaved
)
{
    private bool isWatchingSave;

    private string SiteUrl
    {
        get
        {
            if (!string.IsNullOrEmpty(settings.Value.SiteUrl))
                return settings.Value.SiteUrl.TrimEnd('/');

            var request = http.HttpContext?.Request;
            return request == null ? "" : $"{request.Scheme}://{request.Host}";
        }
    }

    // Photos of the shop itself have a link without the address of the site
    private string Absolute(string link) => link.StartsWith('/') ? SiteUrl + link : link;

    public void OrderConfirmed(Order order) =>
        Add(
            "OrderConfirmed",
            order.BuyerEmail,
            order,
            $"Thank you for your order #{order.Id}",
            "Thank you for your order",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, we've received your payment, and we're getting order #{order.Id} ready.")}
            {OrderLines(order)}
            {Small($"It goes to: {E(Address(order))}")}
            {Button("View your order", $"{SiteUrl}/orders/{order.Id}")}
            {Small("We'll email you again when it's on its way.")}
            """
        );

    public void OrderShipped(Order order)
    {
        var tracking = string.Join(" ", new[] { order.Carrier, order.TrackingNumber }.Where(x => !string.IsNullOrEmpty(x)));
        Add(
            "OrderShipped",
            order.BuyerEmail,
            order,
            $"Your order #{order.Id} is on its way",
            "Your order is on its way",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, order #{order.Id} has left our warehouse.")}
            {(tracking == "" ? "" : Paragraph($"Tracking: <strong>{E(tracking)}</strong>"))}
            {OrderLines(order)}
            {Button("Follow your order", $"{SiteUrl}/orders/{order.Id}")}
            """
        );
    }

    public void OrderDelivered(Order order) =>
        Add(
            "OrderDelivered",
            order.BuyerEmail,
            order,
            $"Your order #{order.Id} has arrived",
            "Your order has arrived",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, order #{order.Id} has been delivered. We hope you enjoy your new gear.")}
            {Button("View your order", $"{SiteUrl}/orders/{order.Id}")}
            {Small($"Something not right? You can send items back within {ReturnRules.ReturnDays} days, from your order page.")}
            """
        );

    public void OrderRefunded(Order order) =>
        Add(
            "OrderRefunded",
            order.BuyerEmail,
            order,
            $"We've refunded order #{order.Id}",
            "Your refund is on its way",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, we've refunded <strong>{Money(order.GetTotal() - order.ReturnedAmount)}</strong> for order #{order.Id}.")}
            {Paragraph("It can take 5 to 10 days before the money is back on your card.")}
            {Button("View your order", $"{SiteUrl}/orders/{order.Id}")}
            """
        );

    /// <summary>For the shop: an order was paid.</summary>
    public async Task NewOrder(Order order)
    {
        var isMismatch = order.OrderStatus == OrderStatus.PaymentMismatch;
        foreach (var to in await AdminAddresses())
            Add(
                "NewOrder",
                to,
                order,
                $"{(isMismatch ? "Check" : "New")} order #{order.Id}: {Money(order.GetTotal())}",
                isMismatch ? $"Order #{order.Id} needs checking" : $"New order #{order.Id}",
                $"""
                {Paragraph(isMismatch
                    ? "The customer paid a different amount than the total. Look up the payment in Stripe before you ship it."
                    : $"{E(order.ShippingAddress.Name)} ({E(order.BuyerEmail)}) paid for order #{order.Id}.")}
                {OrderLines(order)}
                {Button("Open the order", $"{SiteUrl}/admin/orders/{order.Id}")}
                """
            );
    }

    /// <summary>For the shop: a customer wants to send items back.</summary>
    public async Task ReturnRequested(ReturnRequest request, Order order)
    {
        foreach (var to in await AdminAddresses())
            Add(
                "ReturnRequested",
                to,
                order,
                $"Return request for order #{order.Id}",
                $"Return request for order #{order.Id}",
                $"""
                {Paragraph($"{E(order.ShippingAddress.Name)} ({E(order.BuyerEmail)}) wants to send items back. Reason: <strong>{E(ReturnReasons.Label(request.Reason))}</strong>.")}
                {(request.Note == null ? "" : Paragraph($"\"{E(request.Note)}\""))}
                {ReturnLines(request)}
                {Button("Decide on it", $"{SiteUrl}/admin/returns?search={order.Id}")}
                """
            );
    }

    public void ReturnApproved(ReturnRequest request, Order order) =>
        Add(
            "ReturnApproved",
            order.BuyerEmail,
            order,
            $"Your return for order #{order.Id} is approved",
            "Your return is approved",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, you can send these items back to us:")}
            {ReturnLines(request)}
            {(request.Answer == null ? "" : Paragraph($"<strong>From the shop:</strong> {E(request.Answer)}"))}
            {Paragraph("Pack them well, and put your order number in the parcel. We'll refund you as soon as they arrive.")}
            {Button("View your order", $"{SiteUrl}/orders/{order.Id}#returns")}
            """
        );

    public void ReturnRejected(ReturnRequest request, Order order) =>
        Add(
            "ReturnRejected",
            order.BuyerEmail,
            order,
            $"About your return for order #{order.Id}",
            "We can't accept this return",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, we're sorry, but we can't accept the return you asked for.")}
            {(request.Answer == null ? "" : Paragraph($"<strong>Why:</strong> {E(request.Answer)}"))}
            {ReturnLines(request)}
            {Small("Questions? Just reply to this email.")}
            """
        );

    public void ReturnRefunded(ReturnRequest request, Order order) =>
        Add(
            "ReturnRefunded",
            order.BuyerEmail,
            order,
            $"We've refunded your return for order #{order.Id}",
            "Your refund is on its way",
            $"""
            {Paragraph($"Hi {E(FirstName(order))}, we've refunded <strong>{Money(request.RefundAmount ?? 0)}</strong> for the items you sent back.")}
            {ReturnLines(request)}
            {Paragraph("It can take 5 to 10 days before the money is back on your card.")}
            {Button("View your order", $"{SiteUrl}/orders/{order.Id}#returns")}
            """
        );

    /// <summary>For a customer who asked to hear when a sold-out product is back.</summary>
    public void BackInStock(Product product, User user) =>
        Add(
            "BackInStock",
            user.Email!,
            user,
            $"{product.Name} is back in stock",
            "It's back in stock",
            $"""
            {Paragraph($"Hi {E(user.FullName?.Split(' ')[0] ?? "there")}, you asked us to tell you when this is back. It is, but we don't know for how long.")}
            {Items([(product.Name, Absolute(product.PictureUrl), 1, product.GetPrice(DateTime.UtcNow))], [])}
            {Button("Get it now", $"{SiteUrl}/catalog/{product.Id}")}
            {Small("We only send this once. Ask again on the product page if you miss it.")}
            """
        );

    public void Welcome(User user) =>
        Add(
            "Welcome",
            user.Email!,
            user,
            "Welcome to Re-Store",
            $"Welcome, {user.FullName ?? "rider"}",
            $"""
            {Paragraph("Your account is ready. You can now check out faster and follow your orders from payment to delivery.")}
            {Button("Find your gear", $"{SiteUrl}/catalog")}
            """
        );

    public void ResetPassword(User user, string token)
    {
        var link =
            $"{SiteUrl}/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";
        Add(
            "ResetPassword",
            user.Email!,
            user,
            "Choose a new password",
            "Choose a new password",
            $"""
            {Paragraph("Someone, hopefully you, asked to choose a new password for your Re-Store account.")}
            {Button("Choose a new password", link)}
            {Small("The link works once, for a day. If you didn't ask for it, ignore this email: your password stays the same.")}
            """
        );
    }

    public void PasswordChanged(User user) =>
        Add(
            "PasswordChanged",
            user.Email!,
            user,
            "Your password was changed",
            "Your password was changed",
            $"""
            {Paragraph("The password of your Re-Store account was just changed.")}
            {Small($"Wasn't this you? <a href='{E(SiteUrl)}/forgot-password'>Choose a new password now</a>, and write to us.")}
            """
        );

    private async Task<List<string>> AdminAddresses()
    {
        if (!string.IsNullOrEmpty(settings.Value.AdminAddress))
            return [settings.Value.AdminAddress];

        var adminRole = await context.Roles.Where(x => x.Name == "Admin").Select(x => x.Id).FirstOrDefaultAsync();
        return await context
            .UserRoles.Where(x => x.RoleId == adminRole)
            .Join(context.Users, x => x.UserId, x => x.Id, (_, user) => user.Email!)
            .ToListAsync();
    }

    private string OrderLines(Order order)
    {
        var totals = new List<(string, long)> { ("Subtotal", order.Subtotal) };
        if (order.Discount > 0)
            totals.Add(("Discount", -order.Discount));
        totals.Add(("Delivery", order.DeliveryFee));
        totals.Add(("Total", order.GetTotal()));

        return Items(
            order.OrderItems.Select(x => (x.ItemOrdered.Name, Absolute(x.ItemOrdered.PictureUrl), x.Quantity, x.Price)),
            totals
        );
    }

    // The returned items, with what they cost
    private string ReturnLines(ReturnRequest request) =>
        Items(
            request.Items.Select(x =>
                (x.OrderItem.ItemOrdered.Name, Absolute(x.OrderItem.ItemOrdered.PictureUrl), x.Quantity, x.OrderItem.Price)
            ),
            request.RefundAmount is { } amount ? [("Refund", amount)] : []
        );

    private static string FirstName(Order order) => order.ShippingAddress.Name.Split(' ')[0];

    private static string Address(Order order)
    {
        var a = order.ShippingAddress;
        return string.Join(", ", new[] { a.Name, a.Line1, a.Line2, a.City, a.State, a.PostalCode, a.Country }.Where(x => !string.IsNullOrEmpty(x)));
    }

    private void Add(string kind, string to, Order order, string subject, string title, string body) =>
        Add(kind, to, order.Id, order.BuyerEmail, subject, title, body);

    private void Add(string kind, string to, User user, string subject, string title, string body) =>
        Add(kind, to, null, user.Email, subject, title, body);

    private void Add(string kind, string to, int? orderId, string? customer, string subject, string title, string body)
    {
        // The sender starts once the email is saved, and not before: with what caused it
        if (!isWatchingSave)
        {
            context.SavedChanges += (_, _) => emailSaved.Wake();
            isWatchingSave = true;
        }

        var html = Page(title, body, SiteUrl);
        context.EmailMessages.Add(
            new EmailMessage
            {
                Kind = kind,
                To = to,
                OrderId = orderId,
                Customer = customer,
                Subject = subject,
                Html = html,
                Text = ToText(html),
            }
        );
    }

    // For email programs that don't show HTML
    private static string ToText(string html)
    {
        var text = System.Text.RegularExpressions.Regex.Replace(html, "<(head|style)[^>]*>[\\s\\S]*?</\\1>", "");
        text = System.Text.RegularExpressions.Regex.Replace(text, "<a [^>]*href=[\"']([^\"']+)[\"'][^>]*>([\\s\\S]*?)</a>", "$2 ($1)");
        text = System.Text.RegularExpressions.Regex.Replace(text, "<(br|/p|/tr|/h1)[^>]*>", "\n");
        text = System.Text.RegularExpressions.Regex.Replace(text, "<[^>]+>", " ");
        var lines = System.Net.WebUtility.HtmlDecode(text).Split('\n').Select(x => System.Text.RegularExpressions.Regex.Replace(x, "\\s+", " ").Trim()).Where(x => x != "");
        return new StringBuilder().AppendJoin("\n", lines).ToString();
    }
}
