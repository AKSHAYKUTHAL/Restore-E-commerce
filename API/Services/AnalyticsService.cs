using API.Data;
using API.DTOs;
using API.Entities;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.RequestHelpers;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

public class AnalyticsService(StoreContext context)
{
    public const int FailedPaymentDays = 7;

    private const int BestSellerCount = 5;
    private const int TopCustomerCount = 5;

    // Longer periods are easier to read per week
    private const int MaxDailyPoints = 92;

    // How long stock lasts is about now, so it ignores the period that is looked at
    private const int ForecastDays = 30;
    private const int MinSoldForForecast = 3;

    // The most that can be entered as the stock of a product
    private const int MaxStock = 200;

    private record SoldItem(
        int ProductId,
        string Name,
        string PictureUrl,
        int Quantity,
        // After this item's share of the order discount
        decimal Sales,
        decimal? Profit
    );

    private record PaidOrder(
        DateOnly Date,
        DateTime OrderDate,
        string Email,
        string CustomerName,
        long Discount,
        List<SoldItem> Items
    );

    private record Refund(DateOnly Date, long Amount);

    private record UnpaidOrder(DateOnly Date, DateTime OrderDate, string Email, long Total);

    /// <summary>A period, and the same number of days before it to compare with.</summary>
    private record Days(DateOnly From, DateOnly To, TimeZoneInfo Zone)
    {
        public int Count => To.DayNumber - From.DayNumber + 1;
        public DateOnly PreviousFrom => From.AddDays(-Count);

        // A day wider on both sides, because local days don't start when UTC days do. The
        // exact dates are compared later
        public DateTime EarliestUtc => ToUtc(PreviousFrom.AddDays(-1));
        public DateTime LatestUtc => ToUtc(To.AddDays(2));

        public bool IsCurrent(DateOnly date) => date >= From && date <= To;

        public bool IsPrevious(DateOnly date) => date >= PreviousFrom && date < From;

        public DateOnly ToLocal(DateTime utc) =>
            DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utc, Zone));

        private static DateTime ToUtc(DateOnly date) =>
            date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
    }

    public async Task<AnalyticsDto> GetOverview(AnalyticsPeriod period)
    {
        var days = ToDays(period);
        var orders = await GetPaidOrders(days);
        var refunds = await GetRefunds(days);
        var current = orders.Where(x => days.IsCurrent(x.Date)).ToList();

        var daysPerPoint = days.Count > MaxDailyPoints ? 7 : 1;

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
            Summarize(current, [.. refunds.Where(x => days.IsCurrent(x.Date))]),
            Summarize(
                [.. orders.Where(x => days.IsPrevious(x.Date))],
                [.. refunds.Where(x => days.IsPrevious(x.Date))]
            ),
            daysPerPoint,
            GetPoints(current, days, daysPerPoint),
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

    public async Task<ProductAnalyticsDto> GetProducts(AnalyticsPeriod period)
    {
        var days = ToDays(period);
        var sold = (await GetPaidOrders(days))
            .Where(x => days.IsCurrent(x.Date))
            .SelectMany(x => x.Items)
            .ToList();

        // Deleted ones too, because they may have been sold
        var products = await context
            .Products.AsNoTracking()
            .ProjectToAdminDto(DateTime.UtcNow)
            .ToDictionaryAsync(x => x.Id);

        // Orders don't store the type or brand, so these are the current ones
        string TypeOf(SoldItem item) => products.GetValueOrDefault(item.ProductId)?.Type ?? "Unknown";
        string BrandOf(SoldItem item) =>
            products.GetValueOrDefault(item.ProductId)?.Brand ?? "Unknown";

        var recentlySold = await GetQuantitiesSince(DateTime.UtcNow.AddDays(-ForecastDays));
        var lastSold = await GetLastSold();
        var soldIds = sold.Select(x => x.ProductId).ToHashSet();

        var available = products
            .Values.Where(x => !x.IsDeleted && x.Status != ProductStatus.Draft)
            .ToList();
        var forecasts = available
            .Select(x => (Product: x, Sold: recentlySold.GetValueOrDefault(x.Id)))
            .Where(x => x.Sold >= MinSoldForForecast)
            .Select(x => new StockForecastDto(
                x.Product.Id,
                x.Product.Name,
                x.Product.PictureUrl,
                x.Product.QuantityInStock,
                x.Sold,
                Math.Max(x.Product.QuantityInStock, 0) * ForecastDays / x.Sold
            ))
            .OrderBy(x => x.DaysLeft)
            .ThenByDescending(x => x.RecentlySold)
            .ThenBy(x => x.ProductId)
            .ToList();

        return new ProductAnalyticsDto(
            GroupSales(sold, TypeOf),
            GroupSales(sold, BrandOf),
            [
                .. sold.GroupBy(x => x.ProductId)
                    .Select(group =>
                    {
                        var first = group.First();
                        return new ProductSalesDto(
                            group.Key,
                            first.Name,
                            first.PictureUrl,
                            BrandOf(first),
                            TypeOf(first),
                            ToCents(group.Sum(x => x.Sales)),
                            SumProfit(group),
                            group.Sum(x => x.Quantity),
                            CountWithoutCost(group)
                        );
                    })
                    .OrderByDescending(x => x.Sales)
                    .ThenBy(x => x.ProductId),
            ],
            ForecastDays,
            forecasts,
            available.Count(x =>
                x.QuantityInStock > 0 && recentlySold.GetValueOrDefault(x.Id) < MinSoldForForecast
            ),
            [
                .. available
                    .Where(x => x.QuantityInStock > 0 && !soldIds.Contains(x.Id))
                    .Select(x => new UnsoldProductDto(
                        x.Id,
                        x.Name,
                        x.PictureUrl,
                        x.QuantityInStock,
                        x.CostPrice * x.QuantityInStock,
                        lastSold.TryGetValue(x.Id, out var date) ? date : null
                    ))
                    // Products without a known cost come last
                    .OrderByDescending(x => x.TiedUp ?? -1)
                    .ThenByDescending(x => x.QuantityInStock)
                    .ThenBy(x => x.ProductId),
            ]
        );
    }

    public async Task<CustomerAnalyticsDto> GetCustomers(AnalyticsPeriod period)
    {
        var days = ToDays(period);
        var orders = await GetPaidOrders(days);
        var unpaid = await GetUnpaidOrders(days);

        var history = (
            await context
                .Orders.Sold()
                .GroupBy(x => x.BuyerEmail)
                .Select(x => new
                {
                    Email = x.Key,
                    First = x.Min(order => order.OrderDate),
                    Last = x.Max(order => order.OrderDate),
                })
                .ToListAsync()
        )
            .GroupBy(x => ToKey(x.Email))
            .ToDictionary(
                x => x.Key,
                x => (First: days.ToLocal(x.Min(y => y.First)), Last: x.Max(y => y.Last))
            );

        // Their first order ever was in the period that starts here
        bool IsNew(string email, DateOnly from) => history[email].First >= from;

        CustomerSummaryDto SummarizeCustomers(IEnumerable<PaidOrder> ofPeriod, DateOnly from)
        {
            var customers = ofPeriod.ToLookup(x => IsNew(x.Email, from));
            int Count(bool isNew) => customers[isNew].Select(x => x.Email).Distinct().Count();
            long Sales(bool isNew) =>
                ToCents(customers[isNew].SelectMany(x => x.Items).Sum(x => x.Sales));

            return new CustomerSummaryDto(Count(true), Count(false), Sales(true), Sales(false));
        }

        UnfinishedSummaryDto SummarizeUnfinished(Func<DateOnly, bool> isInPeriod)
        {
            var ofPeriod = unpaid.Where(x => isInPeriod(x.Date)).ToList();
            return new UnfinishedSummaryDto(
                ofPeriod.Count,
                ofPeriod.Sum(x => x.Total),
                ofPeriod.Count(x =>
                    history.TryGetValue(x.Email, out var buyer) && buyer.Last > x.OrderDate
                ),
                ofPeriod.Count + orders.Count(x => isInPeriod(x.Date))
            );
        }

        var current = orders.Where(x => days.IsCurrent(x.Date)).ToList();

        return new CustomerAnalyticsDto(
            SummarizeCustomers(current, days.From),
            SummarizeCustomers(orders.Where(x => days.IsPrevious(x.Date)), days.PreviousFrom),
            SummarizeUnfinished(days.IsCurrent),
            SummarizeUnfinished(days.IsPrevious),
            [
                .. current
                    .GroupBy(x => x.Email)
                    .Select(group => new TopCustomerDto(
                        group.Key,
                        group.First().CustomerName,
                        group.Count(),
                        ToCents(group.SelectMany(x => x.Items).Sum(x => x.Sales)),
                        group.First().OrderDate
                    ))
                    .OrderByDescending(x => x.Sales)
                    .ThenByDescending(x => x.Orders)
                    .ThenBy(x => x.Email)
                    .Take(TopCustomerCount),
            ]
        );
    }

    /// <summary>What is low or out of stock, with a suggestion of how many to order.</summary>
    public async Task<ReorderListDto> GetReorderList()
    {
        var products = await context
            .Products.AsNoTracking()
            .Published()
            .NeedsReorder()
            .ProjectToAdminDto(DateTime.UtcNow)
            .ToListAsync();
        var recentlySold = await GetQuantitiesSince(DateTime.UtcNow.AddDays(-ForecastDays));

        return new ReorderListDto(
            ForecastDays,
            [
                .. products
                    .Select(x =>
                    {
                        var level = x.LowStockLevel ?? ProductExtensions.UsualLowStockLevel;
                        var sold = recentlySold.GetValueOrDefault(x.Id);
                        // At least one above the level, or it would still be low
                        var wanted = Math.Min(level + Math.Max(sold, 1), MaxStock);

                        return new ReorderProductDto(
                            x.Id,
                            x.Name,
                            x.PictureUrl,
                            x.Brand,
                            x.Type,
                            x.QuantityInStock,
                            level,
                            sold,
                            wanted - x.QuantityInStock,
                            x.CostPrice
                        );
                    })
                    // Missing sales first: out of stock, and then what sells most
                    .OrderBy(x => x.QuantityInStock > 0)
                    .ThenByDescending(x => x.RecentlySold)
                    .ThenBy(x => x.Name)
                    .ThenBy(x => x.ProductId),
            ]
        );
    }

    public async Task<AttentionDto> GetAttention()
    {
        var products = context.Products.Published();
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

    // Of the period and the one before it, newest first
    private async Task<List<PaidOrder>> GetPaidOrders(Days days)
    {
        var orders = await context
            .Orders.AsNoTracking()
            .Sold()
            .Where(x => x.OrderDate >= days.EarliestUtc && x.OrderDate < days.LatestUtc)
            .OrderByDescending(x => x.OrderDate)
            .Select(order => new
            {
                order.OrderDate,
                order.BuyerEmail,
                CustomerName = order.ShippingAddress.Name,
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

                return new PaidOrder(
                    days.ToLocal(order.OrderDate),
                    order.OrderDate,
                    ToKey(order.BuyerEmail),
                    order.CustomerName,
                    order.Discount,
                    items
                );
            })
            .ToList();
    }

    private async Task<List<Refund>> GetRefunds(Days days)
    {
        var refunds = await context
            .Orders.Where(x =>
                x.OrderStatus == OrderStatus.Refunded
                && x.RefundedAt >= days.EarliestUtc
                && x.RefundedAt < days.LatestUtc
            )
            .Select(x => new
            {
                RefundedAt = x.RefundedAt!.Value,
                // Returned items were refunded before, and are counted on their own
                Amount = x.Subtotal + x.DeliveryFee - x.Discount - x.ReturnedAmount,
            })
            .ToListAsync();

        var returns = await context
            .Returns.Where(x =>
                x.Status == ReturnStatus.Refunded
                && x.RefundedAt >= days.EarliestUtc
                && x.RefundedAt < days.LatestUtc
            )
            .Select(x => new { RefundedAt = x.RefundedAt!.Value, Amount = x.RefundAmount ?? 0 })
            .ToListAsync();

        return
        [
            .. refunds
                .Concat(returns)
                .Where(x => x.Amount > 0)
                .Select(x => new Refund(days.ToLocal(x.RefundedAt), x.Amount)),
        ];
    }

    private async Task<List<UnpaidOrder>> GetUnpaidOrders(Days days)
    {
        var orders = await context
            .Orders.Where(x =>
                x.OrderStatus == OrderStatus.PaymentFailed
                && x.OrderDate >= days.EarliestUtc
                && x.OrderDate < days.LatestUtc
            )
            .Select(x => new
            {
                x.OrderDate,
                x.BuyerEmail,
                Total = x.Subtotal + x.DeliveryFee - x.Discount,
            })
            .ToListAsync();

        return
        [
            .. orders.Select(x => new UnpaidOrder(
                days.ToLocal(x.OrderDate),
                x.OrderDate,
                ToKey(x.BuyerEmail),
                x.Total
            )),
        ];
    }

    private Task<Dictionary<int, int>> GetQuantitiesSince(DateTime from) =>
        context
            .Orders.Sold()
            .Where(x => x.OrderDate >= from)
            .SelectMany(x => x.OrderItems)
            .GroupBy(x => x.ItemOrdered.ProductId)
            .Select(x => new { Id = x.Key, Quantity = x.Sum(item => item.Quantity) })
            .ToDictionaryAsync(x => x.Id, x => x.Quantity);

    private Task<Dictionary<int, DateTime>> GetLastSold() =>
        context
            .Orders.Sold()
            .SelectMany(
                order => order.OrderItems,
                (order, item) => new { item.ItemOrdered.ProductId, order.OrderDate }
            )
            .GroupBy(x => x.ProductId)
            .Select(x => new { Id = x.Key, Date = x.Max(order => order.OrderDate) })
            .ToDictionaryAsync(x => x.Id, x => x.Date);

    private static List<SalesPointDto> GetPoints(
        List<PaidOrder> orders,
        Days days,
        int daysPerPoint
    )
    {
        var ordersByPoint = orders.ToLookup(x =>
            (x.Date.DayNumber - days.From.DayNumber) / daysPerPoint
        );
        var pointCount = (days.Count + daysPerPoint - 1) / daysPerPoint;

        return Enumerable
            .Range(0, pointCount)
            .Select(index =>
            {
                var items = ordersByPoint[index].SelectMany(x => x.Items).ToList();
                var start = days.From.AddDays(index * daysPerPoint);
                var end = start.AddDays(daysPerPoint - 1);

                return new SalesPointDto(
                    start,
                    // The last week can be cut off by the end of the period
                    end > days.To ? days.To : end,
                    ToCents(items.Sum(x => x.Sales)),
                    ToCents(items.Sum(x => x.Profit ?? 0)),
                    ordersByPoint[index].Count(),
                    items.Sum(x => x.Quantity)
                );
            })
            .ToList();
    }

    private static SalesSummaryDto Summarize(List<PaidOrder> orders, List<Refund> refunds)
    {
        var items = orders.SelectMany(x => x.Items).ToList();

        return new SalesSummaryDto(
            ToCents(items.Sum(x => x.Sales)),
            SumProfit(items),
            ToCents(items.Where(x => x.Profit != null).Sum(x => x.Sales)),
            orders.Count,
            items.Sum(x => x.Quantity),
            CountWithoutCost(items),
            orders.Sum(x => x.Discount),
            orders.Count(x => x.Discount > 0),
            refunds.Sum(x => x.Amount),
            refunds.Count
        );
    }

    private static List<GroupSalesDto> GroupSales(
        List<SoldItem> items,
        Func<SoldItem, string> getName
    ) =>
        [
            .. items
                .GroupBy(getName)
                .Select(group => new GroupSalesDto(
                    group.Key,
                    ToCents(group.Sum(x => x.Sales)),
                    SumProfit(group),
                    group.Sum(x => x.Quantity),
                    CountWithoutCost(group)
                ))
                .OrderByDescending(x => x.Sales)
                .ThenBy(x => x.Name),
        ];

    // Null when no cost is known, which is different from no profit
    private static long? SumProfit(IEnumerable<SoldItem> items)
    {
        var known = items.Where(x => x.Profit != null).ToList();
        return known.Count == 0 ? null : ToCents(known.Sum(x => x.Profit!.Value));
    }

    private static int CountWithoutCost(IEnumerable<SoldItem> items) =>
        items.Where(x => x.Profit == null).Sum(x => x.Quantity);

    // The same customer, however the address was typed
    private static string ToKey(string email) => email.ToLowerInvariant();

    private static long ToCents(decimal amount) =>
        (long)Math.Round(amount, MidpointRounding.AwayFromZero);

    private static Days ToDays(AnalyticsPeriod period) =>
        new(period.From!.Value, period.To!.Value, FindZone(period.TimeZone));

    private static TimeZoneInfo FindZone(string? id) =>
        !string.IsNullOrEmpty(id) && TimeZoneInfo.TryFindSystemTimeZoneById(id, out var zone)
            ? zone
            : TimeZoneInfo.Utc;
}
