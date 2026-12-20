using System.ComponentModel.DataAnnotations;
using API.Entities;

namespace API.DTOs;

/// <summary>
/// Changes to one of many products, or a new one. Whatever is null stays as it is.
/// </summary>
public class ProductChangeDto
{
    private const string NotBlank = @"[\s\S]*\S[\s\S]*";
    private const string NotBlankOrComma = @"[^,]*[^,\s][^,]*";

    // Null adds a new product
    public int? Id { get; set; }

    // The patterns don't check empty text
    [MinLength(1)]
    [RegularExpression(NotBlank, ErrorMessage = "Name is required")]
    public string? Name { get; set; }

    [MinLength(1)]
    [RegularExpression(NotBlank, ErrorMessage = "Description is required")]
    public string? Description { get; set; }

    [PriceRange]
    public long? Price { get; set; }

    public SaleDto? Sale { get; set; }

    // Null already means no change
    public bool RemoveSale { get; set; }

    [CostPriceRange]
    public long? CostPrice { get; set; }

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

    public bool RemoveLowStockLevel { get; set; }

    // Empty text removes these
    [StringLength(30)]
    public string? Colour { get; set; }

    [StringLength(100)]
    public string? ColourGroup { get; set; }

    // The first one is the main photo
    [PhotoLinks]
    public List<string>? Photos { get; set; }

    public ProductStatus? Status { get; set; }

    // Only for scheduled products
    public DateTime? PublishAt { get; set; }

    public bool? IsDeleted { get; set; }
}
