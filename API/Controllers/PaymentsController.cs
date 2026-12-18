using API.Data;
using API.DTOs;
using API.Extensions;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Stripe;

namespace API.Controllers;

public class PaymentsController(
    PaymentsService paymentsService,
    OrdersService ordersService,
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

        var intent = await paymentsService.CreateOrUpdatePaymentIntent(cart);

        if (intent == null)
            return BadRequest("Problem with creating payment intent");

        cart.PaymentIntentId ??= intent.Id;
        cart.ClientSecret ??= intent.ClientSecret;

        if (context.ChangeTracker.HasChanges())
        {
            var results = await context.SaveChangesAsync() > 0;

            if (!results)
                return BadRequest("Problem updating the cart with intent");
        }

        return cart.ToDto();
    }

    [HttpPost("webhook")]
    public async Task<IActionResult> StripeWebhook()
    {
        var json = await new StreamReader(Request.Body).ReadToEndAsync();

        try
        {
            var stripeEvent = ConstructStripeEvent(json);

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
