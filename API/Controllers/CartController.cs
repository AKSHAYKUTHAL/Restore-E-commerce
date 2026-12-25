using System;
using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

public class CartController(
    StoreContext context,
    DiscountService discountService,
    PaymentsService paymentsService
) : BaseApiController
{
    [HttpGet]
    public async Task<ActionResult<CartDto>> GetCart()
    {
        var cart = await context.Carts.GetCartWithItems(Request.Cookies["cartId"]);

        if (cart == null)
            return NoContent();

        return await cart.ToDto(context);
    }

    [HttpPost]
    public async Task<ActionResult<CartDto>> AddItemToCart(int productId, int quantity)
    {
        var product = await context.Products.FindAsync(productId);

        if (product == null)
            return BadRequest("Problem adding item to the cart");

        if (!product.IsInShop(DateTime.UtcNow))
            return BadRequest($"{product.Name} is no longer available");

        var cart = await context.Carts.GetCartWithItems(Request.Cookies["cartId"]);

        var inCart = cart?.Items.FirstOrDefault(x => x.ProductId == productId)?.Quantity ?? 0;

        var held = await context.GetHeldStock(cart);
        var available = product.QuantityInStock + held.GetValueOrDefault(productId);

        if (quantity > available - inCart)
        {
            return BadRequest(
                available <= 0
                    ? $"{product.Name} is out of stock"
                    : $"We only have {available} of {product.Name}"
            );
        }

        cart ??= CreateCart();

        cart.AddItem(product, quantity);

        var result = await context.SaveChangesAsync() > 0;

        if (result)
            return CreatedAtAction(nameof(GetCart), await cart.ToDto(context));

        return BadRequest("Problem updating cart");
    }

    [HttpDelete]
    public async Task<ActionResult> RemoveCartItem(int productId, int quantity)
    {
        var cart = await context.Carts.GetCartWithItems(Request.Cookies["cartId"]);

        // return BadRequest("Just testing");

        if (cart == null)
            return BadRequest("Unable to retrieve the cart");

        cart.RemoveItem(productId, quantity);

        var result = await context.SaveChangesAsync() > 0;

        if (result)
            return Ok();

        return BadRequest("Problem updating the cart");
    }

    [HttpPost("{code}")]
    public async Task<ActionResult<CartDto>> AddCouponCode(string code)
    {
        var cart = await context.Carts.GetCartWithItems(Request.Cookies["cartId"]);

        if (cart == null || string.IsNullOrEmpty(cart.ClientSecret))
            return BadRequest("Unable to apply a coupon: cart not found or checkout not started");

        var buyerEmail = User.Identity?.IsAuthenticated == true ? User.GetUsername() : null;
        var (coupon, problem) = await discountService.GetVoucher(code, cart, buyerEmail);

        if (coupon == null)
            return BadRequest(problem);

        // Same coupon already on the cart: nothing to change
        if (cart.Coupon?.CouponId == coupon.CouponId)
            return await cart.ToDto(context);

        cart.Coupon = coupon;

        await paymentsService.CreateOrUpdatePaymentIntent(cart);

        var result = await context.SaveChangesAsync() > 0;

        if (result)
            return await cart.ToDto(context);

        return BadRequest("Problem applying the promo code");
    }

    [HttpDelete("remove-coupon")]
    public async Task<ActionResult> RemoveCouponFromCart()
    {
        var cart = await context.Carts.GetCartWithItems(Request.Cookies["cartId"]);

        if (cart == null || string.IsNullOrEmpty(cart.ClientSecret))
            return BadRequest("Some issue");

        cart.Coupon = null;

        await paymentsService.CreateOrUpdatePaymentIntent(cart);

        var result = await context.SaveChangesAsync() > 0;

        if (result)
            return Ok();

        return BadRequest("Problm removing the coupon");
    }

    private Cart CreateCart()
    {
        var cartId = Guid.NewGuid().ToString();
        var cookieOptions = new CookieOptions
        {
            IsEssential = true,
            Expires = DateTime.UtcNow.AddDays(30),
        };
        Response.Cookies.Append("cartId", cartId, cookieOptions);

        var cart = new Cart { CartId = cartId };

        context.Carts.Add(cart);
        return cart;
    }
}
