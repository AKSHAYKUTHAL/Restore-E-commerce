using System.Linq.Expressions;
using API.Data;
using API.DTOs;
using API.Entities;
using API.RequestHelpers;
using Microsoft.EntityFrameworkCore;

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

    public static IQueryable<Product> NotDeleted(this IQueryable<Product> query) =>
        query.Where(x => !x.IsDeleted);

    // In the shop, or going there at a planned time
    public static IQueryable<Product> Published(this IQueryable<Product> query) =>
        query.Where(x => !x.IsDeleted && !x.IsDraft);

    // What shoppers see
    public static IQueryable<Product> InShop(this IQueryable<Product> query, DateTime now) =>
        query.Published().Where(x => x.PublishedAt == null || x.PublishedAt <= now);

    public static IQueryable<Product> OnSale(this IQueryable<Product> query, DateTime now) =>
        query.WithSale(now).Where(x => x.SaleStart == null || x.SaleStart <= now);

    // Also sales that haven't started yet
    public static IQueryable<Product> WithSale(this IQueryable<Product> query, DateTime now) =>
        query.Where(x => x.SalePrice != null && (x.SaleEnd == null || x.SaleEnd > now));

    public static IQueryable<Product> InView(
        this IQueryable<Product> query,
        ProductView view,
        DateTime now
    ) =>
        view switch
        {
            ProductView.Sale => query.NotDeleted().WithSale(now),
            ProductView.Draft => query.NotDeleted().Where(x => x.IsDraft || x.PublishedAt > now),
            ProductView.Low => query.Published().LowStock(),
            ProductView.Out => query.Published().OutOfStock(),
            ProductView.NoCost => query.Published().WithoutCost(),
            ProductView.Deleted => query.Where(x => x.IsDeleted),
            _ => query.NotDeleted(),
        };

    // Adds or subtracts the admin's change, so items sold in the meantime aren't put back
    public static int ApplyStockChange(int current, int wanted, int loaded) =>
        Math.Max(current + wanted - loaded, 0);

    public static IQueryable<ProductDto> ProjectToDto(
        this IQueryable<Product> query,
        DateTime now
    )
    {
        var newSince = now.AddDays(-ProductRules.DaysNew);

        return query
            .Select(x => new
            {
                Product = x,
                IsOnSale = x.SalePrice != null
                    && (x.SaleStart == null || x.SaleStart <= now)
                    && (x.SaleEnd == null || x.SaleEnd > now),
            })
            .Select(x => new ProductDto
            {
                Id = x.Product.Id,
                Name = x.Product.Name,
                Description = x.Product.Description,
                Price = x.IsOnSale ? x.Product.SalePrice!.Value : x.Product.Price,
                OriginalPrice = x.IsOnSale ? x.Product.Price : null,
                SaleEnd = x.IsOnSale ? x.Product.SaleEnd : null,
                PictureUrl = x.Product.PictureUrl,
                MorePhotos = x
                    .Product.MorePhotos.OrderBy(photo => photo.Position)
                    .Select(photo => photo.Url)
                    .ToList(),
                Type = x.Product.Type,
                Brand = x.Product.Brand,
                QuantityInStock = x.Product.QuantityInStock,
                Colour = x.Product.Colour,
                ColourGroup = x.Product.ColourGroup,
                IsNew = x.Product.PublishedAt != null && x.Product.PublishedAt > newSince,
                Rating = x.Product.Reviews.Where(r => !r.IsHidden).Average(r => (double?)r.Rating),
                ReviewCount = x.Product.Reviews.Count(r => !r.IsHidden),
            });
    }

    public static IQueryable<AdminProductDto> ProjectToAdminDto(
        this IQueryable<Product> query,
        DateTime now
    ) =>
        query
            .Select(x => new
            {
                Product = x,
                HasSale = x.SalePrice != null && (x.SaleEnd == null || x.SaleEnd > now),
            })
            .Select(x => new AdminProductDto
            {
                Id = x.Product.Id,
                Name = x.Product.Name,
                Description = x.Product.Description,
                Price = x.Product.Price,
                SalePrice = x.HasSale ? x.Product.SalePrice : null,
                SaleStart = x.HasSale ? x.Product.SaleStart : null,
                SaleEnd = x.HasSale ? x.Product.SaleEnd : null,
                IsOnSale =
                    x.HasSale && (x.Product.SaleStart == null || x.Product.SaleStart <= now),
                CostPrice = x.Product.CostPrice,
                PictureUrl = x.Product.PictureUrl,
                MorePhotos = x
                    .Product.MorePhotos.OrderBy(photo => photo.Position)
                    .Select(photo => photo.Url)
                    .ToList(),
                Type = x.Product.Type,
                Brand = x.Product.Brand,
                QuantityInStock = x.Product.QuantityInStock,
                LowStockLevel = x.Product.LowStockLevel,
                Colour = x.Product.Colour,
                ColourGroup = x.Product.ColourGroup,
                Status =
                    x.Product.IsDraft ? ProductStatus.Draft
                    : x.Product.PublishedAt != null && x.Product.PublishedAt > now
                        ? ProductStatus.Scheduled
                    : ProductStatus.Live,
                PublishAt =
                    !x.Product.IsDraft
                    && x.Product.PublishedAt != null
                    && x.Product.PublishedAt > now
                        ? x.Product.PublishedAt
                        : null,
                IsDeleted = x.Product.IsDeleted,
                WaitingForStock = x.Product.StockAlerts.Count(alert => alert.NotifiedAt == null),
            });

    /// <param name="salesAt">For shoppers: sorts by what things cost at this time.</param>
    public static IQueryable<Product> Sort(
        this IQueryable<Product> query,
        string? orderBy,
        DateTime? salesAt = null
    )
    {
        // Products without a date are the oldest
        if (orderBy == "newest")
            return query
                .OrderByDescending(x => x.PublishedAt != null)
                .ThenByDescending(x => x.PublishedAt)
                .ThenByDescending(x => x.Id);

        // Products without reviews come last
        if (orderBy == "rating")
            return query
                .OrderByDescending(x =>
                    x.Reviews.Where(r => !r.IsHidden).Average(r => (double?)r.Rating) ?? 0
                )
                .ThenByDescending(x => x.Reviews.Count(r => !r.IsHidden))
                .ThenBy(x => x.Id);

        // Sales without an end come last
        if (orderBy == "endingSoon")
            return query
                .OrderBy(x => x.SaleEnd == null)
                .ThenBy(x => x.SaleEnd)
                .ThenBy(x => x.Id);

        var price = salesAt is { } now ? PriceAt(now) : x => x.Price;

        var sorted = orderBy switch
        {
            "price" => query.OrderBy(price),
            "priceDesc" => query.OrderByDescending(price),
            "stock" => query.OrderBy(x => x.QuantityInStock),
            "stockDesc" => query.OrderByDescending(x => x.QuantityInStock),
            "nameDesc" => query.OrderByDescending(x => x.Name),
            _ => query.OrderBy(x => x.Name),
        };

        // Without a fixed order for equal values, a product can show up on two pages
        return sorted.ThenBy(x => x.Id);
    }

    // What a product costs at some time, for queries
    private static Expression<Func<Product, long>> PriceAt(DateTime now) =>
        x =>
            x.SalePrice != null
            && (x.SaleStart == null || x.SaleStart <= now)
            && (x.SaleEnd == null || x.SaleEnd > now)
                ? x.SalePrice.Value
                : x.Price;

    public static IQueryable<Product> CostsBetween(
        this IQueryable<Product> query,
        long? from,
        long? to,
        DateTime now
    )
    {
        if (from == null && to == null)
            return query;

        var (lowest, highest) = (from ?? 0, to ?? long.MaxValue);

        return query.Where(x =>
            (
                x.SalePrice != null
                && (x.SaleStart == null || x.SaleStart <= now)
                && (x.SaleEnd == null || x.SaleEnd > now)
                    ? x.SalePrice
                    : x.Price
            ) >= lowest
            && (
                x.SalePrice != null
                && (x.SaleStart == null || x.SaleStart <= now)
                && (x.SaleEnd == null || x.SaleEnd > now)
                    ? x.SalePrice
                    : x.Price
            ) <= highest
        );
    }

    /// <summary>
    /// Keeps one product of each colour group: the first, or the latest. Call this after
    /// filtering, so a model shows up when any of its colours matches.
    /// </summary>
    public static IQueryable<Product> OnePerModel(
        this IQueryable<Product> query,
        bool latest = false
    ) =>
        latest
            ? query.Where(x =>
                x.ColourGroup == null
                || !query.Any(other => other.ColourGroup == x.ColourGroup && other.Id > x.Id)
            )
            : query.Where(x =>
                x.ColourGroup == null
                || !query.Any(other => other.ColourGroup == x.ColourGroup && other.Id < x.Id)
            );

    /// <summary>Adds the other colours that are in the shop.</summary>
    public static async Task AddColours(
        this StoreContext context,
        IReadOnlyCollection<ProductDto> products,
        DateTime now
    )
    {
        var groups = products.Select(x => x.ColourGroup).OfType<string>().Distinct().ToList();

        if (groups.Count == 0)
            return;

        var colours = (
            await context
                .Products.InShop(now)
                .Where(x => x.ColourGroup != null && groups.Contains(x.ColourGroup))
                .OrderBy(x => x.Id)
                .Select(x => new { x.ColourGroup, x.Id, x.Name, x.Colour, x.PictureUrl })
                .ToListAsync()
        ).ToLookup(
            x => x.ColourGroup!,
            x => new ProductColourDto(x.Id, x.Name, x.Colour, x.PictureUrl),
            StringComparer.OrdinalIgnoreCase
        );

        foreach (var product in products.Where(x => x.ColourGroup != null))
        {
            var found = colours[product.ColourGroup!].ToList();
            product.Colours = found.Count > 1 ? found : [];
        }
    }

    public static async Task<ProductFiltersDto> GetFilters(
        this IQueryable<Product> query,
        DateTime now
    )
    {
        // As many as the catalog shows, where each model is there once
        var models = query.OnePerModel();
        var brands = await models
            .GroupBy(x => x.Brand)
            .OrderBy(x => x.Key)
            .Select(x => new FilterCountDto(x.Key, x.Count()))
            .ToListAsync();
        var types = await models
            .GroupBy(x => x.Type)
            .OrderBy(x => x.Key)
            .Select(x => new FilterCountDto(x.Key, x.Count()))
            .ToListAsync();
        var onSale = await query.OnSale(now).OnePerModel().CountAsync();
        var prices = query.Select(PriceAt(now)).Select(x => (long?)x);

        return new(
            [.. brands.Select(x => x.Name)],
            [.. types.Select(x => x.Name)],
            onSale > 0,
            brands,
            types,
            onSale,
            await prices.MinAsync() ?? 0,
            await prices.MaxAsync() ?? 0
        );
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
