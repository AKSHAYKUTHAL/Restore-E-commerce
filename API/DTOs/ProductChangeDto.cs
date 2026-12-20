using System.ComponentModel.DataAnnotations;
using API.Entities;

namespace API.DTOs;

/// <summary>Changes to one of many products. Whatever is null stays as it is.</summary>
public class ProductChangeDto
{
    private const string NotBlank = @"[\s\S]*\S[\s\S]*";
    private const string NotBlankOrComma = @"[^,]*[^,\s][^,]*";

    public int Id { get; set; }

    // The patterns don't check empty text
    [MinLength(1)]
    [RegularExpression(NotBlank, ErrorMessage = "Name is required")]
    public string? Name { get; set; }

    [MinLength(1)]
    [RegularExpression(NotBlank, ErrorMessage = "Description is required")]
    public string? Description { get; set; }

    [PriceRange]
    public long? Price { get; set; }

    [CostPriceRange]
    public long? CostPrice { get; set; }

    // Null already means no change
    public bool RemoveCostPrice { get; set; }

    [StringLength(50, MinimumLength = 1)]
    [RegularExpression(NotBlankOrComma, ErrorMessage = "Type is required, without a comma")]
    public string? Type { get; set; }

    [StringLength(50, MinimumLength = 1)]
    [RegularExpression(NotBlankOrComma, ErrorMessage = "Brand is required, without a comma")]
    public string? Brand { get; set; }

    [Range(0, 200)]
    public int? QuantityInStock { get; set; }

    // The stock the admin saw, so items sold since then stay subtracted
    public int? LoadedQuantity { get; set; }

    [AdminStockReason]
    public StockReason? StockReason { get; set; }

    [LowStockLevelRange]
    public int? LowStockLevel { get; set; }

    // Null already means no change
    public bool RemoveLowStockLevel { get; set; }

    public bool? IsDeleted { get; set; }
}

/// <summary>A type of product with a photo of one, for the shop's menu and home page.</summary>
public record CategoryDto(string Name, string PictureUrl);
