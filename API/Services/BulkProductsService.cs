using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>Changes many products at once: either all of them are saved, or none.</summary>
public class BulkProductsService(StoreContext context)
{
    private const int MaxAttempts = 3;

    /// <returns>What is wrong, or null when everything is saved.</returns>
    public async Task<string?> Save(List<ProductChangeDto> changes, string changedBy)
    {
        if (changes.DistinctBy(x => x.Id).Count() != changes.Count)
            return "A product is in the list twice. Nothing was changed";

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                return await TrySave(changes, changedBy);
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
        var products = await context.Products.Where(x => ids.Contains(x.Id)).ToDictionaryAsync(x => x.Id);

        // Everything is checked before anything is changed
        foreach (var change in changes)
        {
            if (!products.TryGetValue(change.Id, out var product))
                return $"Product {change.Id} doesn't exist anymore. Nothing was changed";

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

        foreach (var change in changes)
        {
            var product = products[change.Id];
            Apply(change, product, brands, types);
            context.RecordStockChange(
                product,
                change.StockReason ?? StockReason.Changed,
                changedBy
            );
        }

        await context.SaveChangesAsync();

        return null;
    }

    private static void Apply(
        ProductChangeDto change,
        Product product,
        KnownNames brands,
        KnownNames types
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
