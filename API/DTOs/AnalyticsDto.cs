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
    int ItemsWithoutCost
);

public record SalesPointDto(DateOnly Date, long Sales, long Profit, int Orders);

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

/// <summary>What an admin may have to act on now.</summary>
public record AttentionDto(
    int OutOfStock,
    int LowStock,
    int WithoutCost,
    int PaymentMismatches,
    int FailedPayments,
    int ToShip
);
