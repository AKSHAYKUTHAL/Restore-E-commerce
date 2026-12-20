using API.DTOs;
using API.Entities;
using API.RequestHelpers;

namespace API.Extensions;

public static class ProductExtensions
{
    // For products without their own level. At or below this, the shop shows "Only 5 left",
    // whatever a product's own level is. The client has the same number
    public const int UsualLowStockLevel = 10;

    public static IQueryable<Product> OutOfStock(this IQueryable<Product> query) =>
        query.Where(x => x.QuantityInStock <= 0);

    public static IQueryable<Product> LowStock(this IQueryable<Product> query) =>
        query.NeedsReorder().Where(x => x.QuantityInStock > 0);

    // Low, or out of stock
    public static IQueryable<Product> NeedsReorder(this IQueryable<Product> query) =>
        query.Where(x =>
            x.QuantityInStock <= 0
            || x.QuantityInStock <= (x.LowStockLevel ?? UsualLowStockLevel)
        );

    public static IQueryable<Product> WithoutCost(this IQueryable<Product> query) =>
        query.Where(x => x.CostPrice == null);

    public static IQueryable<Product> InView(this IQueryable<Product> query, ProductView view) =>
        view switch
        {
            ProductView.Low => query.NotDeleted().LowStock(),
            ProductView.Out => query.NotDeleted().OutOfStock(),
            ProductView.NoCost => query.NotDeleted().WithoutCost(),
            ProductView.Deleted => query.Where(x => x.IsDeleted),
            _ => query.NotDeleted(),
        };

    // Adds or subtracts the admin's change, so items sold in the meantime aren't put back
    public static int ApplyStockChange(int current, int wanted, int loaded) =>
        Math.Max(current + wanted - loaded, 0);

    public static IQueryable<AdminProductDto> ProjectToAdminDto(this IQueryable<Product> query) =>
        query.Select(x => new AdminProductDto
        {
            Id = x.Id,
            Name = x.Name,
            Description = x.Description,
            Price = x.Price,
            CostPrice = x.CostPrice,
            PictureUrl = x.PictureUrl,
            Type = x.Type,
            Brand = x.Brand,
            QuantityInStock = x.QuantityInStock,
            LowStockLevel = x.LowStockLevel,
            IsDeleted = x.IsDeleted,
        });

    public static IQueryable<Product> NotDeleted(this IQueryable<Product> query)
    {
        return query.Where(x => !x.IsDeleted);
    }

    public static IQueryable<Product> Sort(this IQueryable<Product> query, string? orderBy)
    {
        var sorted = orderBy switch
        {
            "price" => query.OrderBy(x => x.Price),
            "priceDesc" => query.OrderByDescending(x => x.Price),
            "stock" => query.OrderBy(x => x.QuantityInStock),
            "stockDesc" => query.OrderByDescending(x => x.QuantityInStock),
            "nameDesc" => query.OrderByDescending(x => x.Name),
            _ => query.OrderBy(x => x.Name),
        };

        // Without a fixed order for equal values, a product can show up on two pages
        return sorted.ThenBy(x => x.Id);
    }

    public static IQueryable<Product> Search(this IQueryable<Product> query, string? searchTerm)
    {
        if (string.IsNullOrEmpty(searchTerm))
            return query;

        var lowerCaseSearchTerm = searchTerm.Trim().ToLower();

        return query.Where(x => x.Name.ToLower().Contains(lowerCaseSearchTerm));
    }

    public static IQueryable<Product> Filter(
        this IQueryable<Product> query,
        string? brands,
        string? types
    )
    {
        var brandList = new List<string>();
        var typeList = new List<string>();

        if (!string.IsNullOrEmpty(brands))
        {
            brandList.AddRange([.. brands.ToLower().Split(",")]);
        }

        if (!string.IsNullOrEmpty(types))
        {
            typeList.AddRange([.. types.ToLower().Split(",")]);
        }

        query = query.Where(x => brandList.Count == 0 || brandList.Contains(x.Brand.ToLower()));
        query = query.Where(x => typeList.Count == 0 || typeList.Contains(x.Type.ToLower()));

        return query;
    }
}
