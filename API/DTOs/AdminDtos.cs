using System.ComponentModel.DataAnnotations;
using API.Entities;
using API.RequestHelpers;

namespace API.DTOs;

/// <summary>A product as admins see it, including what shoppers must not see.</summary>
public class AdminProductDto
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public long Price { get; set; }

    // Also before the sale starts, but not once it is over
    public long? SalePrice { get; set; }
    public DateTime? SaleStart { get; set; }
    public DateTime? SaleEnd { get; set; }
    public bool IsOnSale { get; set; }
    public long? CostPrice { get; set; }
    public required string PictureUrl { get; set; }
    public List<string> MorePhotos { get; set; } = [];
    public required string Type { get; set; }
    public required string Brand { get; set; }
    public int QuantityInStock { get; set; }

    // Null means the usual level
    public int? LowStockLevel { get; set; }
    public string? Colour { get; set; }
    public string? ColourGroup { get; set; }
    public ProductStatus Status { get; set; }

    // Only for scheduled products
    public DateTime? PublishAt { get; set; }
    public bool IsDeleted { get; set; }

    // Customers who asked to hear when it is back in stock
    public int WaitingForStock { get; set; }
}

/// <summary>How many products each quick view holds.</summary>
public record ProductCountsDto(
    int All,
    int Sale,
    int Draft,
    int Low,
    int Out,
    int NoCost,
    int Deleted
);

public record AdminProductsDto(
    List<AdminProductDto> Items,
    PaginationMetadata Pagination,
    ProductCountsDto Counts
);

/// <summary>How many orders each tab holds, with the same search and dates.</summary>
public record OrderCountsDto(int All, int ToShip, int Shipped, int Delivered, int Problems);

public record AdminOrdersDto(
    List<OrderDto> Items,
    PaginationMetadata Pagination,
    OrderCountsDto Counts
);

public record EmailSummaryDto(
    int Id,
    string Kind,
    string To,
    int? OrderId,
    string? Customer,
    string Subject,
    DateTime CreatedAt,
    DateTime? SentAt,
    int Attempts,
    string? LastError
);

// Emails that belong together, such as all emails of one order. Key is what the group
// is opened with: an order number, an email address, a kind or a day (yyyy-MM-dd)
public record EmailGroupDto(
    string Key,
    int Count,
    int Sent,
    int Failed,
    int Retrying,
    string LatestSubject,
    string? Customer,
    DateTime LatestAt
);

public record EmailGroupListDto(
    List<EmailGroupDto> Items,
    PaginationMetadata Pagination,
    bool CanSend
);

// Whether an email service is set up, so emails are really sent
public record EmailListDto(
    List<EmailSummaryDto> Items,
    PaginationMetadata Pagination,
    bool CanSend
);

/// <param name="ReturnedAmount">Given back for returned items</param>
/// <param name="Returns">How many returns the customer asked for</param>
public record AdminOrderDto(
    OrderDto Order,
    string PaymentIntentId,
    bool StockReturned,
    long ReturnedAmount,
    int Returns
);

public class ShippingDto
{
    [MaxLength(60)]
    public string? Carrier { get; set; }

    [MaxLength(100)]
    public string? TrackingNumber { get; set; }
}

public record RefundDto(bool ReturnStock);

public class UpdatePriceDto
{
    [PriceRange]
    public long Price { get; set; }
}

public class UpdateCostPriceDto
{
    // Null removes it
    [CostPriceRange]
    public long? CostPrice { get; set; }
}

public class UpdateStockDto
{
    [Range(0, 200)]
    public int QuantityInStock { get; set; }

    // The stock shown to the admin when they started typing
    public int LoadedQuantity { get; set; }

    [AdminStockReason]
    public StockReason? StockReason { get; set; }
}
