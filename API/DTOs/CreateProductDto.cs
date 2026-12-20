using System;
using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class CreateProductDto
{
    [Required]
    public string Name { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required]
    [PriceRange]
    public long Price { get; set; }

    [CostPriceRange]
    public long? CostPrice { get; set; }

    // Either a new photo, or the product to take it from
    public IFormFile? File { get; set; }

    public int? CopyPhotoFrom { get; set; }

    // [Required]
    // public required string PictureUrl { get; set; } = string.Empty;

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

    [LowStockLevelRange]
    public int? LowStockLevel { get; set; }
}
