using API.Data;
using API.DTOs;
using API.Entities;
using API.Entities.OrderAggregate;
using Microsoft.EntityFrameworkCore;

namespace API.Extensions;

public static class CartExtensions
{
    /// <summary>
    /// Stock this cart already holds through an order that isn't paid yet, per product.
    /// It is still available to this customer, for example to retry after a declined card.
    /// </summary>
    public static async Task<Dictionary<int, int>> GetHeldStock(
        this StoreContext context,
        Cart? cart
    )
    {
        if (string.IsNullOrEmpty(cart?.PaymentIntentId))
            return [];

        var order = await context
            .Orders.AsNoTracking()
            .Include(x => x.OrderItems)
            .FirstOrDefaultAsync(x =>
                x.PaymentIntentId == cart.PaymentIntentId && x.OrderStatus == OrderStatus.Pending
            );

        return order?.OrderItems.ToDictionary(x => x.ItemOrdered.ProductId, x => x.Quantity) ?? [];
    }

    public static async Task<CartDto> ToDto(this Cart cart, StoreContext context)
    {
        var held = await context.GetHeldStock(cart);
        var now = DateTime.UtcNow;

        return new CartDto
        {
            CartId = cart.CartId,
            ClientSecret = cart.ClientSecret,
            PaymentIntentId = cart.PaymentIntentId,
            Coupon = cart.Coupon,
            Items = cart
                .Items.Select(x => new CartItemDto
                {
                    ProductId = x.ProductId,
                    Name = x.Product.Name,
                    Price = x.Product.GetPrice(now),
                    OriginalPrice = x.Product.IsOnSale(now) ? x.Product.Price : null,
                    Brand = x.Product.Brand,
                    Type = x.Product.Type,
                    PictureUrl = x.Product.PictureUrl,
                    Quantity = x.Quantity,
                    // What isn't in the shop can't be bought, whatever is left of it
                    QuantityInStock = x.Product.IsInShop(now)
                        ? x.Product.QuantityInStock + held.GetValueOrDefault(x.ProductId)
                        : 0,
                    IsUnavailable = !x.Product.IsInShop(now),
                })
                .ToList(),
        };
    }

    public static async Task<Cart?> GetCartWithItems(this IQueryable<Cart> query, string? cartId)
    {
        return await query
            .Include(x => x.Items)
                .ThenInclude(x => x.Product)
            .FirstOrDefaultAsync(x => x.CartId == cartId);
    }
}
