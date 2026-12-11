using API.Entities;
using Stripe;

namespace API.Services;

public class PaymentsService(IConfiguration config, DiscountService discountService)
{
    public async Task<PaymentIntent> CreateOrUpdatePaymentIntent(
        Cart cart,
        bool removeDiscount = false
    )
    {
        StripeConfiguration.ApiKey = config["StripeSettings:SecretKey"];

        var service = new PaymentIntentService();

        var intent = new PaymentIntent();

        var subtotal = cart.Items.Sum(x => x.Quantity * x.Product.Price);
        var deliveryFee = subtotal > 10000 ? 0 : 500;

        long discount = 0;

        if (cart.Coupon != null)
        {
            discount = await discountService.CalculateDiscountFromAmount(
                cart.Coupon,
                subtotal,
                removeDiscount
            );
        }

        var total = subtotal - discount + deliveryFee;

        if (string.IsNullOrEmpty(cart.PaymentIntentId))
        {
            var options = new PaymentIntentCreateOptions
            {
                Amount = total,
                Currency = "usd",
                AllowedPaymentMethodTypes = ["card"],
            };
            intent = await service.CreateAsync(options);
        }
        else
        {
            var options = new PaymentIntentUpdateOptions { Amount = total };
            intent = await service.UpdateAsync(cart.PaymentIntentId, options);
        }
        return intent;
    }
}
