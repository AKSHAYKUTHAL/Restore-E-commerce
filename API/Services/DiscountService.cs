using API.Entities;
using Stripe;

namespace API.Services;

public class DiscountService(IStripeClient stripe)
{
    /// <summary>
    /// The coupon behind a voucher code, or null when the code is unknown, expired or deleted.
    /// </summary>
    public async Task<AppCoupon?> GetCouponFromPromoCode(string code)
    {
        // Stripe only counts a code as active while it can still be used
        var promoCodes = await new PromotionCodeService(stripe).ListAsync(
            new PromotionCodeListOptions { Code = code, Active = true }
        );

        var promoCode = promoCodes.FirstOrDefault();
        var couponId = promoCode?.Promotion?.CouponId;

        if (promoCode == null || couponId == null)
            return null;

        Coupon coupon;

        try
        {
            coupon = await new CouponService(stripe).GetAsync(couponId);
        }
        catch (StripeException ex) when (ex.StripeError?.Code == "resource_missing")
        {
            return null;
        }

        return new AppCoupon
        {
            Name = coupon.Name ?? promoCode.Code,
            AmountOff = coupon.AmountOff,
            PercentOff = coupon.PercentOff,
            PromotionCode = promoCode.Code,
            CouponId = coupon.Id,
        };
    }

    public async Task<bool> IsStillValid(AppCoupon coupon)
    {
        var current = await GetCouponFromPromoCode(coupon.PromotionCode);

        return current?.CouponId == coupon.CouponId;
    }

    // Uses the saved values: Stripe doesn't allow a coupon's discount to be changed
    public static long CalculateDiscount(AppCoupon? coupon, long amount)
    {
        if (coupon == null)
            return 0;

        var discount =
            coupon.AmountOff
            ?? (long)
                Math.Round(
                    amount * ((coupon.PercentOff ?? 0) / 100),
                    MidpointRounding.AwayFromZero
                );

        return Math.Min(discount, amount);
    }
}
