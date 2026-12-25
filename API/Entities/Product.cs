using System.ComponentModel.DataAnnotations;

namespace API.Entities;

/// <summary>Never sent to the shop as it is: ProductDto leaves out what is private.</summary>
public class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }

    // The normal price. GetPrice tells what it costs right now
    public long Price { get; set; }

    // Without a start the sale is on already, and without an end it goes on
    public long? SalePrice { get; set; }
    public DateTime? SaleStart { get; set; }
    public DateTime? SaleEnd { get; set; }

    // What the shop pays for it, in cents
    public long? CostPrice { get; set; }

    // The main photo
    public required string PictureUrl { get; set; }
    public string? PublicId { get; set; }
    public List<ProductPhoto> MorePhotos { get; set; } = [];

    public required string Type { get; set; }
    public required string Brand { get; set; }
    public int QuantityInStock { get; set; }

    // Products with the same group are one model in several colours
    [MaxLength(30)]
    public string? Colour { get; set; }

    [MaxLength(100)]
    public string? ColourGroup { get; set; }

    // At or below this, admins are told to order more. Null means the usual level
    public int? LowStockLevel { get; set; }

    // Shoppers don't see drafts
    public bool IsDraft { get; set; }

    // When it came or comes into the shop. Null for products from before this was stored
    public DateTime? PublishedAt { get; set; }

    // Its place on the home page, when an admin chose it for that
    public int? HomePosition { get; set; }

    // Deleted products are hidden, not erased: carts and past orders still refer to them
    public bool IsDeleted { get; set; }

    public List<Review> Reviews { get; set; } = [];
    public List<StockAlert> StockAlerts { get; set; } = [];

    // Changed by SQL Server on every update, so conflicting stock changes are detected
    [Timestamp]
    public byte[] RowVersion { get; set; } = null!;
}
