using API.Data;
using API.Entities;
using API.Entities.OrderAggregate;
using Microsoft.EntityFrameworkCore;

namespace API.Extensions;

/// <summary>
/// Call these right before saving. They compare the stock with what was loaded, so a product
/// whose stock went down and up again before the save gets no history.
/// </summary>
public static class StockHistoryExtensions
{
    public static void RecordStockChange(
        this StoreContext context,
        Product product,
        StockReason reason,
        string? changedBy,
        Order? order = null
    )
    {
        var entry = context.Entry(product);
        var before =
            entry.State == EntityState.Added
                ? 0
                : entry.Property(x => x.QuantityInStock).OriginalValue;
        var change = product.QuantityInStock - before;

        if (change == 0)
            return;

        context.StockChanges.Add(
            new StockChange
            {
                Product = product,
                Change = change,
                StockAfter = product.QuantityInStock,
                Reason = reason,
                Order = order,
                ChangedBy = changedBy,
            }
        );
    }

    public static void RecordStockChanges(
        this StoreContext context,
        Order order,
        StockReason reason,
        string? changedBy = null
    )
    {
        foreach (var product in context.Products.Local.ToList())
            context.RecordStockChange(product, reason, changedBy, order);
    }
}
