namespace API.Services.Notifications;

/// <param name="Group">How several of them read as one. Null for kinds that are never put together</param>
public record NotificationKind(
    string Name,
    string Label,
    string Description,
    bool ForAdmins,
    bool IsAlwaysOn = false,
    NotificationGroup? Group = null
);

/// <param name="Title">The title for this many things</param>
/// <param name="Link">The page that lists all of them</param>
/// <param name="TextStart">Comes before the names, such as "Orders " before "#12 and #13"</param>
public record NotificationGroup(Func<int, string> Title, string Link, string TextStart = "");

/// <summary>Every kind of notification, with the names the settings show.</summary>
public static class NotificationKinds
{
    public const string OrderConfirmed = "OrderConfirmed";
    public const string PaymentFailed = "PaymentFailed";
    public const string OrderShipped = "OrderShipped";
    public const string OrderDelivered = "OrderDelivered";
    public const string OrderRefunded = "OrderRefunded";
    public const string PasswordChanged = "PasswordChanged";
    public const string ReviewReply = "ReviewReply";
    public const string BackInStock = "BackInStock";
    public const string ReturnUpdate = "ReturnUpdate";

    public const string NewOrder = "NewOrder";
    public const string CheckPayment = "CheckPayment";
    public const string FailedPayment = "FailedPayment";
    public const string LowStock = "LowStock";
    public const string OutOfStock = "OutOfStock";
    public const string EmailFailed = "EmailFailed";
    public const string OrderReleased = "OrderReleased";
    public const string NewReview = "NewReview";
    public const string ReturnRequested = "ReturnRequested";

    public static readonly IReadOnlyList<NotificationKind> All =
    [
        new(OrderConfirmed, "Order confirmed", "When we've received your payment", false),
        new(PaymentFailed, "Payment failed", "When a payment doesn't go through", false),
        new(OrderShipped, "Order shipped", "When your order is on its way", false),
        new(OrderDelivered, "Order delivered", "When your order has arrived", false),
        new(OrderRefunded, "Refund sent", "When we refund an order", false),
        new(
            PasswordChanged,
            "Password changed",
            "Always on, so you hear about it if it wasn't you",
            false,
            IsAlwaysOn: true
        ),
        new(ReviewReply, "Reply to your review", "When the shop answers a review you wrote", false),
        new(
            BackInStock,
            "Back in stock",
            "When a product you asked about can be bought again",
            false,
            Group: new(n => $"{n} products you wanted are back", "/catalog")
        ),
        new(ReturnUpdate, "Returns", "When we approve, refuse or refund a return", false),
        new(NewOrder, "New order", "When a customer pays", true),
        new(CheckPayment, "Payment to check", "When a payment doesn't match the order total", true),
        new(
            FailedPayment,
            "Failed payment",
            "When a customer's payment doesn't go through",
            true,
            Group: new(n => $"{n} payments failed", "/admin/orders?status=PaymentFailed", "Orders ")
        ),
        new(
            LowStock,
            "Low stock",
            "When a sale brings a product down to its low stock level",
            true,
            Group: new(n => $"{n} products are low on stock", "/admin/products?view=Low")
        ),
        new(
            OutOfStock,
            "Out of stock",
            "When a sale takes the last one of a product",
            true,
            Group: new(n => $"{n} products are out of stock", "/admin/products?view=Out")
        ),
        new(
            EmailFailed,
            "Email not sent",
            "When an email still fails after every try",
            true,
            Group: new(n => $"{n} emails couldn't be sent", "/admin/emails?state=Failed", "To ")
        ),
        new(
            OrderReleased,
            "Unpaid order released",
            "When an order isn't paid in time, and its items go back in stock",
            true,
            Group: new(
                n => $"{n} unpaid orders were released",
                "/admin/orders?status=PaymentFailed",
                "Orders "
            )
        ),
        new(
            NewReview,
            "New review",
            "When a customer reviews a product",
            true,
            Group: new(n => $"{n} new reviews", "/admin/reviews", "Of ")
        ),
        new(
            ReturnRequested,
            "Return request",
            "When a customer asks to send items back",
            true,
            Group: new(n => $"{n} return requests", "/admin/returns", "Orders ")
        ),
    ];

    public static NotificationKind? Find(string name) => All.FirstOrDefault(x => x.Name == name);

    public static IEnumerable<NotificationKind> For(bool isAdmin) =>
        All.Where(x => isAdmin || !x.ForAdmins);

    // Muted kinds are saved with the user, separated by commas
    public static bool IsMuted(string? muted, string kind) =>
        Find(kind)?.IsAlwaysOn != true
        && muted != null
        && muted.Split(',').Contains(kind);
}
