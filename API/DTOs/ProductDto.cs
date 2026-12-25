using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

/// <summary>A product as shoppers see it.</summary>
public class ProductDto
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }

    // What it costs right now
    public long Price { get; set; }

    // Only during a sale
    public long? OriginalPrice { get; set; }
    public DateTime? SaleEnd { get; set; }

    public required string PictureUrl { get; set; }
    public List<string> MorePhotos { get; set; } = [];
    public required string Type { get; set; }
    public required string Brand { get; set; }
    public int QuantityInStock { get; set; }
    public bool IsNew { get; set; }
    public string? Colour { get; set; }
    public string? ColourGroup { get; set; }

    // The average of the shown reviews, from 1 to 5. Null without reviews
    public double? Rating { get; set; }
    public int ReviewCount { get; set; }

    // The same model in every colour, with this one. Empty when there is only one
    public List<ProductColourDto> Colours { get; set; } = [];
}

public record ProductColourDto(int Id, string Name, string? Colour, string PictureUrl);

/// <summary>A type of product with a photo of one, for the shop's menu and home page.</summary>
public record CategoryDto(string Name, string PictureUrl, int Count);

public record FilterCountDto(string Name, int Count);

public record ProductFiltersDto(
    List<string> Brands,
    List<string> Types,
    bool HasSales,
    List<FilterCountDto> BrandCounts,
    List<FilterCountDto> TypeCounts,
    int SaleCount,
    // What the cheapest and the most expensive product cost right now
    long MinPrice,
    long MaxPrice
);

/// <summary>Chosen by an admin, or else the most expensive products.</summary>
public record HomeProductsDto(bool IsChosen, List<ProductDto> Products);

public class SaleDto
{
    [SalePriceRange]
    public long Price { get; set; }
    public DateTime? Start { get; set; }
    public DateTime? End { get; set; }
}

public class SalePriceRangeAttribute : RangeAttribute
{
    public SalePriceRangeAttribute()
        : base(100, 10_000_000) => ErrorMessage = "The sale price must be at least $1";
}

/// <summary>Links to photos, for products that come from a file.</summary>
public class PhotoLinksAttribute : ValidationAttribute
{
    public PhotoLinksAttribute() =>
        ErrorMessage = "Each product needs 1 to 6 photos, with links that start with https://";

    public override bool IsValid(object? value) =>
        value is not List<string> links
        || links.Count is >= 1 and <= Extensions.ProductRules.MaxPhotos && links.All(IsPhoto);

    // The shop's own photos have a link without https://
    private static bool IsPhoto(string link) =>
        link.StartsWith("/images/", StringComparison.Ordinal)
        || Uri.TryCreate(link, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps;
}
