using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace API.Entities;

public class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public long Price { get; set; }

    // What the shop pays for it, in cents. Hidden because the shop's API returns this class
    [JsonIgnore]
    public long? CostPrice { get; set; }
    public required string PictureUrl { get; set; }
    public required string Type { get; set; }
    public required string Brand { get; set; }
    public int QuantityInStock { get; set; }

    // At or below this, admins are told to order more. Null means the usual level
    [JsonIgnore]
    public int? LowStockLevel { get; set; }
    public string? PublicId { get; set; }

    // Deleted products are hidden, not erased: carts and past orders still refer to them
    [JsonIgnore]
    public bool IsDeleted { get; set; }

    // Changed by SQL Server on every update, so conflicting stock changes are detected
    [Timestamp]
    [JsonIgnore]
    public byte[] RowVersion { get; set; } = null!;
}
