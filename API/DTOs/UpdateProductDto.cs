using System;
using System.ComponentModel.DataAnnotations;
using API.Entities;

namespace API.DTOs;

public class UpdateProductDto
{
    public int Id { get; set; }

    [Required]
    public string Name { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required]
    [PriceRange]
    public long Price { get; set; }

    [CostPriceRange]
    public long? CostPrice { get; set; }

    [SalePriceRange]
    public long? SalePrice { get; set; }

    public DateTime? SaleStart { get; set; }

    public DateTime? SaleEnd { get; set; }

    // All photos in order, the main one first: "new" for the next one of Files, or else the
    // link of a photo the product already has
    public List<string> Photos { get; set; } = [];

    public List<IFormFile> Files { get; set; } = [];

    [Required]
    [StringLength(50)]
    [RegularExpression("[^,]+", ErrorMessage = "Type can't contain a comma")]
    public required string Type { get; set; }

    [Required]
    [StringLength(50)]
    [RegularExpression("[^,]+", ErrorMessage = "Brand can't contain a comma")]
    public required string Brand { get; set; }

    [Required]
    [Range(0, 200)]
    public int QuantityInStock { get; set; }

    // The stock shown when the form was opened
    public int? LoadedQuantity { get; set; }

    [AdminStockReason]
    public StockReason? StockReason { get; set; }

    [LowStockLevelRange]
    public int? LowStockLevel { get; set; }

    [StringLength(30)]
    public string? Colour { get; set; }

    [StringLength(100)]
    public string? ColourGroup { get; set; }

    public ProductStatus Status { get; set; }

    // Only for scheduled products
    public DateTime? PublishAt { get; set; }
}
