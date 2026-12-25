using API.Data;
using API.DTOs;
using API.Extensions;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stripe;

namespace API.Controllers;

public class PaymentsController(
    PaymentsService paymentsService,
    OrdersService ordersService,
    Services.DiscountService discountService,
    StoreContext context,
    IConfiguration config,
    ILogger<PaymentsController> logger
) : BaseApiController
{
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<CartDto>> CreateOrUpdatePaymentIntent()
    {
        var cart = await context.Carts.GetCartWithItems(Request.Cookies["cartId"]);

        if (cart == null || cart.Items.Count == 0)
            return BadRequest("Your cart is empty");

        string? removedVoucher = null;
        PaymentIntent intent;

        try
        {
            if (cart.Coupon != null && await discountService.Recheck(cart, User.GetUsername()) != null)
            {
                removedVoucher = cart.Coupon.PromotionCode;
                cart.Coupon = null;
            }

            intent = await paymentsService.CreateOrUpdatePaymentIntent(cart);
        }
        catch (Exception ex) when (ex is StripeException or HttpRequestException)
        {
            logger.LogError(ex, "Failed to prepare the payment for cart {CartId}", cart.CartId);
            return BadRequest("We couldn't reach our payment provider. Please try again.");
        }

        cart.PaymentIntentId ??= intent.Id;
        cart.ClientSecret ??= intent.ClientSecret;

        if (context.ChangeTracker.HasChanges())
            await context.SaveChangesAsync();

        var cartDto = await cart.ToDto(context);
        cartDto.RemovedVoucher = removedVoucher;

        if (intent.Status is "succeeded" or "processing")
            cartDto.PaidOrderId = await context
                .Orders.Where(x =>
                    x.PaymentIntentId == intent.Id && x.BuyerEmail == User.GetUsername()
                )
                .Select(x => (int?)x.Id)
                .FirstOrDefaultAsync();

        return cartDto;
    }

    [HttpPost("webhook")]
    public async Task<IActionResult> StripeWebhook()
    {
        var json = await new StreamReader(Request.Body).ReadToEndAsync();

        try
        {
            var stripeEvent = ConstructStripeEvent(json);

            if (stripeEvent is { Type: "charge.refunded", Data.Object: Charge charge })
            {
                // Partial refunds keep the order as it is
                if (charge.Refunded && charge.PaymentIntentId != null)
                    await ordersService.MarkRefunded(charge.PaymentIntentId, charge.AmountRefunded);

                return Ok();
            }

            // Acknowledge events we don't use, otherwise Stripe keeps resending them
            if (stripeEvent.Data.Object is not PaymentIntent intent)
                return Ok();

            switch (stripeEvent.Type)
            {
                case "payment_intent.succeeded":
                    await ordersService.MarkPaymentSucceeded(intent.Id, intent.Amount);
                    break;
                case "payment_intent.payment_failed":
                    await ordersService.MarkPaymentFailed(intent.Id);
                    break;
                case "payment_intent.canceled":
                    await ordersService.MarkPaymentFailed(intent.Id, intentCanceled: true);
                    break;
            }

            return Ok();
        }
        catch (StripeException ex)
        {
            logger.LogError(ex, "Stripe webhook error");
            return StatusCode(StatusCodes.Status500InternalServerError, "Webhook error");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "An unexpected error has occurred");
            return StatusCode(StatusCodes.Status500InternalServerError, "Unexpected error");
        }
    }

    private Event ConstructStripeEvent(string json)
    {
        try
        {
            return EventUtility.ConstructEvent(
                json,
                Request.Headers["Stripe-Signature"],
                config["StripeSettings:WhSecret"],
                throwOnApiVersionMismatch: false
            );
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to construct stripe event");
            throw new StripeException("Invalid signature");
        }
    }
}
