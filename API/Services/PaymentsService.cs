using API.Entities;
using API.Extensions;
using Stripe;

namespace API.Services;

public class PaymentsService(IStripeClient stripe)
{
    private readonly PaymentIntentService intents = new(stripe);
    private readonly RefundService refunds = new(stripe);

    /// <summary>
    /// Sets the amount to pay for a cart. If the cart was already paid, the paid payment is
    /// returned unchanged, so check its status.
    /// </summary>
    public async Task<PaymentIntent> CreateOrUpdatePaymentIntent(Cart cart)
    {
        var now = DateTime.UtcNow;
        var subtotal = cart.Items.Sum(x => x.Quantity * x.Product.GetPrice(now));
        var deliveryFee = subtotal > 10000 ? 0 : 500;
        var total = subtotal - DiscountService.CalculateDiscount(cart.Coupon, subtotal) + deliveryFee;

        if (!string.IsNullOrEmpty(cart.PaymentIntentId))
        {
            try
            {
                return await intents.UpdateAsync(
                    cart.PaymentIntentId,
                    new PaymentIntentUpdateOptions { Amount = total }
                );
            }
            catch (StripeException ex)
                when (ex.StripeError?.Code == "payment_intent_unexpected_state")
            {
                var current = await intents.GetAsync(cart.PaymentIntentId);

                if (current.Status != "canceled")
                    return current;

                // A canceled payment can't be used again, so start a new one
                cart.PaymentIntentId = null;
                cart.ClientSecret = null;
            }
        }

        return await intents.CreateAsync(
            new PaymentIntentCreateOptions
            {
                Amount = total,
                Currency = "usd",
                AllowedPaymentMethodTypes = ["card"],
            }
        );
    }

    /// <summary>
    /// Cancels a payment that hasn't completed. Paid, processing and already canceled
    /// payments are returned unchanged.
    /// </summary>
    public async Task<PaymentIntent> CancelUnlessPaid(string paymentIntentId)
    {
        var intent = await intents.GetAsync(paymentIntentId);

        if (intent.Status is "succeeded" or "processing" or "canceled")
            return intent;

        return await intents.CancelAsync(paymentIntentId);
    }

    /// <summary>
    /// Gives back what is left of a payment, or only the amount. Safe to repeat: Stripe never
    /// refunds more than the payment, and a payment that is already refunded counts as done.
    /// Partial refunds need a key that names them, so a repeat isn't a second refund.
    /// </summary>
    public async Task Refund(string paymentIntentId, long? amount = null, string? key = null)
    {
        try
        {
            var refund = await refunds.CreateAsync(
                new RefundCreateOptions { PaymentIntent = paymentIntentId, Amount = amount },
                key == null ? null : new RequestOptions { IdempotencyKey = key }
            );

            if (refund.Status is "failed" or "canceled")
                throw new StripeException($"The refund of {paymentIntentId} is {refund.Status}");
        }
        catch (StripeException ex) when (ex.StripeError?.Code == "charge_already_refunded")
        {
            // Refunded earlier, for example in the Stripe dashboard
        }
    }
}
