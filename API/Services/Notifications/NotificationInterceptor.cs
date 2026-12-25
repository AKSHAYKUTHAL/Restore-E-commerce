using System.Runtime.CompilerServices;
using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using API.RequestHelpers;
using API.Services.Emails;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Options;

namespace API.Services.Notifications;

/// <summary>
/// Runs on every save. Before it, it notices sales that bring a product low or out of stock,
/// and stock that comes back for customers who asked about it. It finds who each new
/// notification is for, leaves out the kinds they turned off, and puts
/// one together with an unread one of the same kind. After it, it sends them to the pages
/// of those users.
/// </summary>
public class NotificationInterceptor(
    IHubContext<NotificationHub> hub,
    IOptions<EmailSettings> emailSettings,
    IHttpContextAccessor http,
    EmailSignal emailSaved,
    ILogger<NotificationInterceptor> logger
) : SaveChangesInterceptor
{
    // An unread notification takes in new ones of its kind for this long
    private static readonly TimeSpan GroupFor = TimeSpan.FromHours(24);
    private static readonly TimeSpan KeepFor = TimeSpan.FromDays(90);
    private const int MaxItems = 20;

    // A save can be tried again: a stock change only counts once
    private readonly ConditionalWeakTable<StockChange, object> seenStockChanges = new();
    private DateTime nextCleanUp = DateTime.MinValue;

    private record Recipient(string Id, string? Email, string? Muted);

    public override async ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default
    )
    {
        if (eventData.Context is StoreContext context)
            await Prepare(context, cancellationToken);
        return result;
    }

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result
    )
    {
        if (eventData.Context is StoreContext context)
            Prepare(context, CancellationToken.None).GetAwaiter().GetResult();
        return result;
    }

    public override async ValueTask<int> SavedChangesAsync(
        SaveChangesCompletedEventData eventData,
        int result,
        CancellationToken cancellationToken = default
    )
    {
        if (eventData.Context is StoreContext context)
            await Send(context, cancellationToken);
        return result;
    }

    public override int SavedChanges(SaveChangesCompletedEventData eventData, int result)
    {
        if (eventData.Context is StoreContext context)
            Send(context, CancellationToken.None).GetAwaiter().GetResult();
        return result;
    }

    private async Task Prepare(StoreContext context, CancellationToken cancellationToken)
    {
        var drafts = new List<Notification>();

        var restocked = new List<Product>();
        foreach (var entry in context.ChangeTracker.Entries<StockChange>().ToList())
            if (entry.State == EntityState.Added)
            {
                if (FromStockChange(entry.Entity) is { } draft)
                    drafts.Add(draft);
                else if (IsBackInStock(entry.Entity))
                    restocked.Add(entry.Entity.Product);
            }

        if (restocked.Count > 0)
            drafts.AddRange(await TellWaitingCustomers(context, restocked, cancellationToken));

        // Not saved as they are: they become one notification for each user
        foreach (var entry in context.ChangeTracker.Entries<Notification>().ToList())
            if (entry.State == EntityState.Added && entry.Entity.UserId == "")
            {
                drafts.Add(entry.Entity);
                entry.State = EntityState.Detached;
            }

        if (drafts.Count == 0)
            return;

        var admins = drafts.Any(x => x.ForAdmins)
            ? await Admins(context, cancellationToken)
            : [];
        var emails = drafts
            .Where(x => x.ForEmail != null)
            .Select(x => x.ForEmail!.ToUpperInvariant())
            .Distinct()
            .ToList();
        // Customers without an account, or one that was deleted, are left out
        var customers =
            emails.Count == 0
                ? []
                : await context
                    .Users.Where(x => emails.Contains(x.NormalizedEmail!))
                    .Select(x => new Recipient(x.Id, x.NormalizedEmail, x.MutedNotifications))
                    .ToListAsync(cancellationToken);

        foreach (var draft in drafts)
        {
            var recipients = draft.ForAdmins
                ? admins
                : customers.Where(x => x.Email == draft.ForEmail?.ToUpperInvariant());

            foreach (var recipient in recipients)
            {
                if (NotificationKinds.IsMuted(recipient.Muted, draft.Kind))
                    continue;

                var notification = Copy(draft, recipient.Id);
                var group = NotificationKinds.Find(draft.Kind)?.Group;
                var earlier = group == null
                    ? null
                    : await FindEarlier(context, notification, cancellationToken);

                if (group != null && earlier != null)
                    Join(earlier, notification, group);
                else
                {
                    context.Notifications.Add(notification);
                    earlier = notification;
                }

                context.NotificationsToSend.Add(earlier);
            }
        }

        // For the unread notifications that took in new ones
        context.ChangeTracker.DetectChanges();
    }

    // A sale that brought a product to its low stock level, or took the last one
    private Notification? FromStockChange(StockChange change)
    {
        if (change.Reason != StockReason.Order || change.Change >= 0)
            return null;

        var product = change.Product;
        if (product == null || product.IsDraft || product.IsDeleted)
            return null;

        var before = change.StockAfter - change.Change;
        var level = product.LowStockLevel ?? ProductExtensions.UsualLowStockLevel;
        var draft =
            change.StockAfter <= 0 && before > 0 ? Notifier.OutOfStock(product)
            : change.StockAfter > 0 && change.StockAfter <= level && before > level
                ? Notifier.LowStock(product)
            : null;

        return draft != null && seenStockChanges.TryAdd(change, true) ? draft : null;
    }

    // Stock that came back for a product that shoppers can buy
    private bool IsBackInStock(StockChange change)
    {
        var product = change.Product;
        return change.Change > 0
            && change.StockAfter > 0
            && change.StockAfter - change.Change <= 0
            && product != null
            && product.IsInShop(DateTime.UtcNow)
            && seenStockChanges.TryAdd(change, true);
    }

    // Emails the customers who asked, once, and returns their notifications
    private async Task<List<Notification>> TellWaitingCustomers(
        StoreContext context,
        List<Product> products,
        CancellationToken cancellationToken
    )
    {
        var ids = products.Select(x => x.Id).ToList();
        var alerts = await context
            .StockAlerts.Include(x => x.User)
            .Where(x => ids.Contains(x.ProductId) && x.NotifiedAt == null)
            .ToListAsync(cancellationToken);

        if (alerts.Count == 0)
            return [];

        var emails = new EmailOutbox(context, emailSettings, http, emailSaved);
        var now = DateTime.UtcNow;
        var notifications = new List<Notification>();

        foreach (var alert in alerts)
        {
            var product = products.First(x => x.Id == alert.ProductId);
            alert.NotifiedAt = now;

            if (alert.User.Email is not { } email)
                continue;

            emails.BackInStock(product, alert.User);
            notifications.Add(Notifier.BackInStock(product, email));
        }

        return notifications;
    }

    private static Task<List<Recipient>> Admins(
        StoreContext context,
        CancellationToken cancellationToken
    ) =>
        (
            from userRole in context.UserRoles
            join role in context.Roles on userRole.RoleId equals role.Id
            join user in context.Users on userRole.UserId equals user.Id
            where role.Name == "Admin"
            select new Recipient(user.Id, user.NormalizedEmail, user.MutedNotifications)
        ).ToListAsync(cancellationToken);

    private static Notification Copy(Notification draft, string userId) =>
        new()
        {
            UserId = userId,
            Kind = draft.Kind,
            Title = draft.Title,
            Text = draft.Text,
            Link = draft.Link,
            OrderId = draft.OrderId,
            Items = draft.Items,
        };

    // An unread notification of the same kind, also one added in this save
    private static async Task<Notification?> FindEarlier(
        StoreContext context,
        Notification notification,
        CancellationToken cancellationToken
    )
    {
        var since = DateTime.UtcNow - GroupFor;
        bool IsEarlier(Notification x) =>
            x.UserId == notification.UserId
            && x.Kind == notification.Kind
            && x.ReadAt == null
            && x.CreatedAt > since;

        var added = context
            .ChangeTracker.Entries<Notification>()
            .Where(x => x.State == EntityState.Added && IsEarlier(x.Entity))
            .Select(x => x.Entity)
            .LastOrDefault();

        return added
            ?? await context
                .Notifications.Where(x =>
                    x.UserId == notification.UserId
                    && x.Kind == notification.Kind
                    && x.ReadAt == null
                    && x.CreatedAt > since
                )
                .OrderByDescending(x => x.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);
    }

    private static void Join(Notification earlier, Notification notification, NotificationGroup group)
    {
        var items = (earlier.Items ?? "")
            .Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .ToList();
        var item = notification.Items ?? "";

        // The same thing again, such as a product that was low before: only bring it up
        if (!items.Contains(item))
        {
            items.Insert(0, item);
            earlier.Count++;
        }

        earlier.Items = string.Join('\n', items.Take(MaxItems));
        earlier.Title = earlier.Count == 1 ? notification.Title : group.Title(earlier.Count);
        earlier.Text = earlier.Count == 1 ? notification.Text : group.TextStart + Names(items, earlier.Count);
        earlier.Link = earlier.Count == 1 ? notification.Link : group.Link;
        earlier.OrderId = earlier.Count == 1 ? notification.OrderId : null;
        earlier.CreatedAt = DateTime.UtcNow;
    }

    // "A, B and 3 more", or "A and B"
    private static string Names(List<string> items, int count)
    {
        var shown = items.Take(count > 3 ? 2 : 3).ToList();
        var rest = count - shown.Count;
        return rest > 0
            ? $"{string.Join(", ", shown)} and {rest} more"
            : shown.Count == 1
                ? shown[0]
                : $"{string.Join(", ", shown[..^1])} and {shown[^1]}";
    }

    private async Task Send(StoreContext context, CancellationToken cancellationToken)
    {
        if (context.NotificationsToSend.Count == 0)
            return;

        // Ones from a save that failed were thrown away, or are still waiting for theirs
        var saved = context
            .NotificationsToSend.Where(x => context.Entry(x).State == EntityState.Unchanged)
            .ToList();
        context.NotificationsToSend.RemoveWhere(x => context.Entry(x).State != EntityState.Added);

        foreach (var user in saved.GroupBy(x => x.UserId))
        {
            try
            {
                await hub
                    .Clients.User(user.Key)
                    .SendAsync(
                        NotificationHub.Method,
                        user.Select(NotificationDto.From).ToList(),
                        cancellationToken
                    );
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // They see it when they next open the bell
                logger.LogWarning(ex, "Failed to send notifications to {UserId}", user.Key);
            }
        }

        await CleanUp(context, cancellationToken);
    }

    // Once a day at most, and only while the database is awake anyway
    private async Task CleanUp(StoreContext context, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        if (now < nextCleanUp)
            return;

        nextCleanUp = now.AddDays(1);
        try
        {
            var before = now - KeepFor;
            await context
                .Notifications.Where(x => x.CreatedAt < before)
                .ExecuteDeleteAsync(cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Failed to remove old notifications");
        }
    }
}
