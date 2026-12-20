namespace API.DTOs;

/// <summary>
/// Paid orders only. Sales are after discounts and without delivery fees. Profit is null when
/// nothing that was sold has a known cost.
/// </summary>
public record SalesSummaryDto(
    long Sales,
    long? Profit,
    // The part of the sales that the profit is based on
    long SalesWithCost,
    int Orders,
    int ItemsSold,
    int ItemsWithoutCost,
    long Discounts,
    int DiscountedOrders,
    // By the day the money went back. Refunded orders are not part of the sales
    long Refunds,
    int RefundedOrders
);

// The end is the last day that the point covers
public record SalesPointDto(DateOnly Date, DateOnly End, long Sales, long Profit, int Orders,
    int Items
);

public record BestSellerDto(
    int ProductId,
    string Name,
    string PictureUrl,
    long Sales,
    int Quantity
);

public record AnalyticsDto(
    SalesSummaryDto Current,
    SalesSummaryDto Previous,
    // Days covered by each point
    int DaysPerPoint,
    List<SalesPointDto> Points,
    List<BestSellerDto> BestByMoney,
    List<BestSellerDto> BestByQuantity
);

/// <summary>What was sold of one type or brand.</summary>
public record GroupSalesDto(
    string Name,
    long Sales,
    long? Profit,
    int Quantity,
    int ItemsWithoutCost
);

public record ProductSalesDto(
    int ProductId,
    string Name,
    string PictureUrl,
    string Brand,
    string Type,
    long Sales,
    long? Profit,
    int Quantity,
    int ItemsWithoutCost
);

/// <summary>How long the stock lasts when a product keeps selling as it did lately.</summary>
public record StockForecastDto(
    int ProductId,
    string Name,
    string PictureUrl,
    int QuantityInStock,
    int RecentlySold,
    int DaysLeft
);

public record UnsoldProductDto(
    int ProductId,
    string Name,
    string PictureUrl,
    int QuantityInStock,
    // What the stock cost. Null without a cost price
    long? TiedUp,
    // Null when it was never sold
    DateTime? LastSold
);

public record ProductAnalyticsDto(
    List<GroupSalesDto> Types,
    List<GroupSalesDto> Brands,
    List<ProductSalesDto> Products,
    // The days that the forecasts are based on
    int ForecastDays,
    List<StockForecastDto> Forecasts,
    // In stock, but with too few sales for a forecast
    int WithoutForecast,
    List<UnsoldProductDto> Unsold
);

public record CustomerSummaryDto(
    // Bought for the first time
    int NewCustomers,
    int ReturningCustomers,
    long NewSales,
    long ReturningSales
);

public record UnfinishedSummaryDto(
    int Orders,
    // What the customers would have paid, with delivery
    long Value,
    // Orders whose customer did pay for another order later
    int PaidLater,
    // Every order that was paid or given up, to compare with
    int AllOrders
);

public record TopCustomerDto(
    string Email,
    string Name,
    int Orders,
    long Sales,
    DateTime LastOrder
);

public record CustomerAnalyticsDto(
    CustomerSummaryDto Current,
    CustomerSummaryDto Previous,
    UnfinishedSummaryDto Unfinished,
    UnfinishedSummaryDto PreviousUnfinished,
    List<TopCustomerDto> TopCustomers
);

/// <summary>What an admin may have to act on now.</summary>
public record AttentionDto(
    int OutOfStock,
    int LowStock,
    int WithoutCost,
    int PaymentMismatches,
    int FailedPayments,
    int ToShip
);
