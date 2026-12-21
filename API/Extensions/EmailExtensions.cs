using System.Globalization;
using System.Linq.Expressions;
using API.DTOs;
using API.Entities;
using API.RequestHelpers;
using API.Services.Emails;
using Microsoft.EntityFrameworkCore;

namespace API.Extensions;

/// <summary>Finding emails, and putting the ones that belong together in groups.</summary>
public static class EmailExtensions
{
    private const int Max = EmailSender.MaxAttempts;

    // Emails that aren't about an order are together in this group
    public const string NoOrder = "none";

    public static IQueryable<EmailMessage> Search(this IQueryable<EmailMessage> query, string? searchTerm)
    {
        var term = searchTerm?.Trim().TrimStart('#');
        if (string.IsNullOrEmpty(term))
            return query;

        if (int.TryParse(term, out var orderId))
            return query.Where(x => x.OrderId == orderId || x.Subject.Contains(term));

        return query.Where(x =>
            x.To.Contains(term) || (x.Customer != null && x.Customer.Contains(term)) || x.Subject.Contains(term)
        );
    }

    public static IQueryable<EmailMessage> InState(this IQueryable<EmailMessage> query, EmailState state) =>
        state switch
        {
            EmailState.Unsent => query.Where(x => x.SentAt == null && x.Attempts == 0),
            EmailState.Retrying => query.Where(x => x.SentAt == null && x.Attempts > 0 && x.Attempts < Max),
            EmailState.Failed => query.Where(x => x.SentAt == null && x.Attempts >= Max),
            _ => query,
        };

    /// <summary>Only the emails of one group, by the key that EmailGroupDto has.</summary>
    public static IQueryable<EmailMessage> InGroup(
        this IQueryable<EmailMessage> query,
        EmailGrouping by,
        string? key,
        int offset
    )
    {
        if (string.IsNullOrEmpty(key))
            return query;

        switch (by)
        {
            case EmailGrouping.Order when key == NoOrder:
                return query.Where(x => x.OrderId == null);
            case EmailGrouping.Order:
                return int.TryParse(key, out var orderId) ? query.Where(x => x.OrderId == orderId) : query.Where(x => false);
            case EmailGrouping.Customer:
                return query.Where(x => (x.Customer ?? x.To) == key);
            case EmailGrouping.Kind:
                return query.Where(x => x.Kind == key);
            default:
                if (!DateTime.TryParseExact(key, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
                    return query.Where(x => false);

                // Midnight of the admin, in UTC
                var from = DateTime.SpecifyKind(day.AddMinutes(-offset), DateTimeKind.Utc);
                var to = from.AddDays(1);
                return query.Where(x => x.CreatedAt >= from && x.CreatedAt < to);
        }
    }

    /// <summary>A page of groups, the group with the newest email first.</summary>
    public static Task<PagedList<EmailGroupDto>> ToGroupPage(
        this IQueryable<EmailMessage> query,
        EmailParams emailParams
    )
    {
        var offset = emailParams.Offset;
        return emailParams.By switch
        {
            EmailGrouping.Order => query.ToGroupPage(x => x.OrderId, x => x?.ToString() ?? NoOrder, emailParams),
            EmailGrouping.Customer => query.ToGroupPage(x => x.Customer ?? x.To, x => x, emailParams),
            EmailGrouping.Kind => query.ToGroupPage(x => x.Kind, x => x, emailParams),
            _ => query.ToGroupPage(
                x => x.CreatedAt.AddMinutes(offset).Date,
                x => x.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                emailParams
            ),
        };
    }

    private static async Task<PagedList<EmailGroupDto>> ToGroupPage<TKey>(
        this IQueryable<EmailMessage> query,
        Expression<Func<EmailMessage, TKey>> groupBy,
        Func<TKey, string> toKey,
        PaginationParams pages
    )
    {
        var groups = query
            .GroupBy(groupBy)
            .Select(g => new GroupRow<TKey>
            {
                Key = g.Key,
                Count = g.Count(),
                LatestId = g.Max(x => x.Id),
                Sent = g.Count(x => x.SentAt != null),
                Failed = g.Count(x => x.SentAt == null && x.Attempts >= Max),
                Retrying = g.Count(x => x.SentAt == null && x.Attempts > 0 && x.Attempts < Max),
            });

        var count = await groups.CountAsync();
        var rows = await groups
            .OrderByDescending(x => x.LatestId)
            .Skip((pages.PageNumber - 1) * pages.PageSize)
            .Take(pages.PageSize)
            .ToListAsync();

        // The newest email of each group, to show what the group is about
        var latestIds = rows.Select(x => x.LatestId).ToList();
        var latest = await query
            .Where(x => latestIds.Contains(x.Id))
            .Select(x => new { x.Id, x.Subject, x.CreatedAt, Customer = x.Customer ?? x.To })
            .ToDictionaryAsync(x => x.Id);

        var items = rows.Select(x =>
            {
                var email = latest[x.LatestId];
                return new EmailGroupDto(
                    toKey(x.Key),
                    x.Count,
                    x.Sent,
                    x.Failed,
                    x.Retrying,
                    email.Subject,
                    email.Customer,
                    email.CreatedAt
                );
            })
            .ToList();

        return new PagedList<EmailGroupDto>(items, count, pages.PageNumber, pages.PageSize);
    }

    public static IQueryable<EmailSummaryDto> ProjectToSummary(this IQueryable<EmailMessage> query) =>
        query.Select(x => new EmailSummaryDto(
            x.Id,
            x.Kind,
            x.To,
            x.OrderId,
            x.Customer,
            x.Subject,
            x.CreatedAt,
            x.SentAt,
            x.Attempts,
            x.LastError
        ));

    private class GroupRow<TKey>
    {
        public required TKey Key { get; init; }
        public int Count { get; init; }
        public int LatestId { get; init; }
        public int Sent { get; init; }
        public int Failed { get; init; }
        public int Retrying { get; init; }
    }
}
