using System.ComponentModel.DataAnnotations;
using API.Entities;
using API.RequestHelpers;

namespace API.DTOs;

/// <summary>The reasons an admin can choose. The others are set by the app itself.</summary>
public class AdminStockReasonAttribute : AllowedValuesAttribute
{
    public AdminStockReasonAttribute()
        : base(
            null,
            StockReason.Changed,
            StockReason.Delivery,
            StockReason.Damaged,
            StockReason.Lost,
            StockReason.Counted,
            StockReason.Import
        ) => ErrorMessage = "This reason can't be chosen";
}

/// <summary>Above this, even a full stock of 200 would always be low.</summary>
public class LowStockLevelRangeAttribute : RangeAttribute
{
    public LowStockLevelRangeAttribute()
        : base(0, 199) => ErrorMessage = "The low-stock level must be between 0 and 199";
}

public record StockChangeDto(
    int Id,
    DateTime Date,
    int Change,
    int StockAfter,
    StockReason Reason,
    int? OrderId,
    string? ChangedBy
);

public record StockHistoryDto(List<StockChangeDto> Items, PaginationMetadata Pagination);

public record ReorderProductDto(
    int ProductId,
    string Name,
    string PictureUrl,
    string Brand,
    string Type,
    int QuantityInStock,
    int LowStockLevel,
    int RecentlySold,
    // A suggestion: enough to stay above the low-stock level for the same number of days
    int ToOrder,
    long? CostPrice
);

public record ReorderListDto(int Days, List<ReorderProductDto> Products);
