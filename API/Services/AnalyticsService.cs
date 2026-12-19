using API.Data;
using API.DTOs;
using API.Entities.OrderAggregate;
using API.Extensions;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

public class AnalyticsService(StoreContext context)
{
    public const int FailedPaymentDays = 7;

    private const int BestSellerCount = 5;

    // Longer periods are easier to read per week
    private const int MaxDailyPoints = 92;

    private record SoldItem(
        int ProductId,
        string Name,
        string PictureUrl,
        int Quantity,
        // After this item's share of the order discount
        decimal Sales,
        decimal? Profit
    );

    private record PaidOrder(DateOnly Date, List<SoldItem> Items);

    public async Task<AnalyticsDto> GetAnalytics(int days, string? timeZone)
    {
        // "Today" depends on where the admin is
        var zone = FindZone(timeZone);
        var today = LocalDate(DateTime.UtcNow, zone);
        var start = today.AddDays(1 - days);
        var previousStart = start.AddDays(-days);

        var orders = await GetPaidOrders(previousStart, zone);
        var current = orders.Where(x => x.Date >= start && x.Date <= today).ToList();
        var previous = orders.Where(x => x.Date >= previousStart && x.Date < start).ToList();

        var daysPerPoint = days > MaxDailyPoints ? 7 : 1;
        var ordersByPoint = current.ToLookup(x =>
            (x.Date.DayNumber - start.DayNumber) / daysPerPoint
        );
        var pointCount = (days + daysPerPoint - 1) / daysPerPoint;

        var points = Enumerable
            .Range(0, pointCount)
            .Select(index =>
            {
                var items = ordersByPoint[index].SelectMany(x => x.Items).ToList();

                return new SalesPointDto(
                    start.AddDays(index * daysPerPoint),
                    ToCents(items.Sum(x => x.Sales)),
                    ToCents(items.Sum(x => x.Profit ?? 0)),
                    ordersByPoint[index].Count()
                );
            })
            .ToList();

        var products = current
            .SelectMany(x => x.Items)
            .GroupBy(x => x.ProductId)
            .Select(group => new BestSellerDto(
                group.Key,
                // Orders are newest first, so this is the latest name and photo
                group.First().Name,
                group.First().PictureUrl,
                ToCents(group.Sum(x => x.Sales)),
                group.Sum(x => x.Quantity)
            ))
            .ToList();

        return new AnalyticsDto(
            Summarize(current),
            Summarize(previous),
            daysPerPoint,
            points,
            [
                .. products
                    .OrderByDescending(x => x.Sales)
                    .ThenByDescending(x => x.Quantity)
                    .ThenBy(x => x.ProductId)
                    .Take(BestSellerCount),
            ],
            [
                .. products
                    .OrderByDescending(x => x.Quantity)
                    .ThenByDescending(x => x.Sales)
                    .ThenBy(x => x.ProductId)
                    .Take(BestSellerCount),
            ]
        );
    }

    public async Task<AttentionDto> GetAttention()
    {
        var products = context.Products.NotDeleted();
        var orders = context.Orders;

        return new AttentionDto(
            await products.OutOfStock().CountAsync(),
            await products.LowStock().CountAsync(),
            await products.WithoutCost().CountAsync(),
            await orders.CountAsync(x => x.OrderStatus == OrderStatus.PaymentMismatch),
            await orders
                .PlacedInLast(FailedPaymentDays)
                .CountAsync(x => x.OrderStatus == OrderStatus.PaymentFailed),
            await orders.CountAsync(x => x.OrderStatus == OrderStatus.PaymentReceived)
        );
    }

    private async Task<List<PaidOrder>> GetPaidOrders(DateOnly from, TimeZoneInfo zone)
    {
        // A day early, because the local day can start before the UTC day. The exact
        // dates are compared later
        var fromUtc = from.AddDays(-1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var orders = await context
            .Orders.AsNoTracking()
            .Sold()
            .Where(x => x.OrderDate >= fromUtc)
            .OrderByDescending(x => x.OrderDate)
            .Select(order => new
            {
                order.OrderDate,
                order.Subtotal,
                order.Discount,
                Items = order
                    .OrderItems.Select(item => new
                    {
                        item.ItemOrdered.ProductId,
                        item.ItemOrdered.Name,
                        item.ItemOrdered.PictureUrl,
                        item.Price,
                        item.CostPrice,
                        item.Quantity,
                    })
                    .ToList(),
            })
            .ToListAsync();

        // For orders placed before their product had a cost price
        var currentCosts = await context
            .Products.Where(x => x.CostPrice != null)
            .ToDictionaryAsync(x => x.Id, x => x.CostPrice);

        return orders
            .Select(order =>
            {
                var paidShare =
                    order.Subtotal == 0 ? 1 : 1 - (decimal)order.Discount / order.Subtotal;

                var items = order
                    .Items.Select(item =>
                    {
                        var sales = item.Price * item.Quantity * paidShare;
                        var cost =
                            item.CostPrice ?? currentCosts.GetValueOrDefault(item.ProductId);

                        return new SoldItem(
                            item.ProductId,
                            item.Name,
                            item.PictureUrl,
                            item.Quantity,
                            sales,
                            sales - cost * item.Quantity
                        );
                    })
                    .ToList();

                return new PaidOrder(LocalDate(order.OrderDate, zone), items);
            })
            .ToList();
    }

    private static SalesSummaryDto Summarize(List<PaidOrder> orders)
    {
        var items = orders.SelectMany(x => x.Items).ToList();
        var withCost = items.Where(x => x.Profit != null).ToList();

        return new SalesSummaryDto(
            ToCents(items.Sum(x => x.Sales)),
            withCost.Count == 0 ? null : ToCents(withCost.Sum(x => x.Profit!.Value)),
            ToCents(withCost.Sum(x => x.Sales)),
            orders.Count,
            items.Sum(x => x.Quantity),
            items.Where(x => x.Profit == null).Sum(x => x.Quantity)
        );
    }

    private static long ToCents(decimal amount) =>
        (long)Math.Round(amount, MidpointRounding.AwayFromZero);

    private static DateOnly LocalDate(DateTime utc, TimeZoneInfo zone) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utc, zone));

    private static TimeZoneInfo FindZone(string? id) =>
        !string.IsNullOrEmpty(id) && TimeZoneInfo.TryFindSystemTimeZoneById(id, out var zone)
            ? zone
            : TimeZoneInfo.Utc;
}
