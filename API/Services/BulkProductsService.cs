using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>
/// Changes or adds many products at once: either all of them are saved, or none.
/// </summary>
public class BulkProductsService(StoreContext context)
{
    private const int MaxAttempts = 3;

    /// <returns>What is wrong, or null when everything is saved.</returns>
    public async Task<string?> Save(List<ProductChangeDto> changes, string changedBy)
    {
        var ids = changes.Where(x => x.Id != null).Select(x => x.Id).ToList();

        if (ids.Distinct().Count() != ids.Count)
            return "A product is in the list twice. Nothing was changed";

        return await Retry(() => TrySave(changes, changedBy));
    }

    /// <summary>Chooses the products for the home page, in this order.</summary>
    public Task<string?> SetHomeProducts(List<int> ids) =>
        Retry(async () =>
        {
            var products = await context
                .Products.Where(x => x.HomePosition != null || ids.Contains(x.Id))
                .ToListAsync();

            foreach (var product in products)
            {
                var position = ids.IndexOf(product.Id);
                product.HomePosition = position < 0 ? null : position;
            }

            await context.SaveChangesAsync();
            return null;
        });

    private async Task<string?> Retry(Func<Task<string?>> save)
    {
        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                return await save();
            }
            catch (DbUpdateConcurrencyException)
            {
                // Something sold in the meantime: start again from fresh stock levels
                context.ChangeTracker.Clear();
            }
        }

        return "These products are being changed elsewhere right now. Nothing was changed, "
            + "please try again";
    }

    private async Task<string?> TrySave(List<ProductChangeDto> changes, string changedBy)
    {
        var ids = changes.Select(x => x.Id).ToList();
        var products = await context
            .Products.Include(x => x.MorePhotos)
            .Where(x => ids.Contains(x.Id))
            .ToDictionaryAsync(x => x.Id);

        foreach (var change in changes)
        {
            if (change.Id is not { } id)
            {
                if (IsIncomplete(change))
                    return "A new product needs a name, description, price, brand, type, stock "
                        + "and photo. Nothing was changed";
                continue;
            }

            if (!products.TryGetValue(id, out var product))
                return $"Product {id} doesn't exist anymore. Nothing was changed";

            if (product.IsDeleted && change.IsDeleted == null)
                return $"{product.Name} was deleted. Nothing was changed";
        }

        var existing = await context
            .Products.NotDeleted()
            .Select(x => new { x.Brand, x.Type })
            .Distinct()
            .ToListAsync();
        var brands = new KnownNames(existing.Select(x => x.Brand));
        var types = new KnownNames(existing.Select(x => x.Type));

        var photos = await FindPhotos(changes);
        var now = DateTime.UtcNow;

        foreach (var change in changes)
        {
            var product = change.Id is { } id ? products[id] : AddProduct(change);

            // Nothing is saved until every product is right
            if (Apply(change, product, brands, types, photos, now) is { } error)
                return $"{error}. Nothing was changed";

            context.RecordStockChange(
                product,
                change.Id == null
                    ? StockReason.NewProduct
                    : change.StockReason ?? StockReason.Changed,
                changedBy
            );
        }

        await context.SaveChangesAsync();

        return null;
    }

    private static bool IsIncomplete(ProductChangeDto change) =>
        change.Name == null
        || change.Description == null
        || change.Price == null
        || change.Brand == null
        || change.Type == null
        || change.QuantityInStock == null
        || change.Photos == null;

    private Product AddProduct(ProductChangeDto change)
    {
        var product = new Product
        {
            Name = change.Name!,
            Description = change.Description!,
            Brand = change.Brand!,
            Type = change.Type!,
            PictureUrl = change.Photos![0],
            // Until its status is set
            IsDraft = true,
        };
        change.Status ??= ProductStatus.Live;
        context.Products.Add(product);
        return product;
    }

    // Photos that were uploaded here keep their id, so they can be deleted later
    private async Task<Dictionary<string, Photo>> FindPhotos(List<ProductChangeDto> changes)
    {
        var links = changes.SelectMany(x => x.Photos ?? []).Distinct().ToList();

        if (links.Count == 0)
            return [];

        var known = await context
            .Products.Where(x => links.Contains(x.PictureUrl) && x.PublicId != null)
            .Select(x => new { Url = x.PictureUrl, x.PublicId })
            .Concat(
                context
                    .ProductPhotos.Where(x => links.Contains(x.Url) && x.PublicId != null)
                    .Select(x => new { x.Url, x.PublicId })
            )
            .ToListAsync();
        var ids = known.GroupBy(x => x.Url).ToDictionary(x => x.Key, x => x.First().PublicId);

        return links.ToDictionary(x => x, x => new Photo(x, ids.GetValueOrDefault(x)));
    }

    /// <returns>What is wrong, or null when the change is possible.</returns>
    private static string? Apply(
        ProductChangeDto change,
        Product product,
        KnownNames brands,
        KnownNames types,
        Dictionary<string, Photo> photos,
        DateTime now
    )
    {
        product.Name = change.Name?.Trim() ?? product.Name;
        product.Description = change.Description?.Trim() ?? product.Description;
        product.Price = change.Price ?? product.Price;
        product.CostPrice = change.RemoveCostPrice ? null : change.CostPrice ?? product.CostPrice;
        product.LowStockLevel = change.RemoveLowStockLevel
            ? null
            : change.LowStockLevel ?? product.LowStockLevel;
        product.IsDeleted = change.IsDeleted ?? product.IsDeleted;

        if (change.Brand != null)
            product.Brand = brands.Reuse(change.Brand);

        if (change.Type != null)
            product.Type = types.Reuse(change.Type);

        if (change.QuantityInStock is { } wanted)
            product.QuantityInStock = ProductExtensions.ApplyStockChange(
                product.QuantityInStock,
                wanted,
                change.LoadedQuantity ?? product.QuantityInStock
            );

        if (change.Colour != null)
            product.Colour = ProductRules.TrimToNull(change.Colour);

        if (change.ColourGroup != null)
            product.ColourGroup = ProductRules.TrimToNull(change.ColourGroup);

        if (change.Photos != null)
            product.SetPhotos([.. change.Photos.Distinct().Select(x => photos[x])]);

        if (change.RemoveSale || change.Sale != null)
            product.SetSale(change.Sale);

        if (
            change.Status is { } status
            && product.SetStatus(status, change.PublishAt, now) is { } error
        )
            return error;

        return product.CheckSale(now);
    }

    /// <summary>
    /// "angular " becomes the existing "Angular", so the shop doesn't list a brand twice. Also
    /// when the first one is in the same list of changes.
    /// </summary>
    private class KnownNames(IEnumerable<string> names)
    {
        private readonly Dictionary<string, string> known = names
            .GroupBy(x => x, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(x => x.Key, x => x.First(), StringComparer.OrdinalIgnoreCase);

        public string Reuse(string typed)
        {
            var name = typed.Trim();

            if (known.TryGetValue(name, out var existing))
                return existing;

            return known[name] = name;
        }
    }
}
