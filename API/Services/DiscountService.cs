using System;
using API.Entities;
using Stripe;

namespace API.Services;

public class DiscountService
{
    public DiscountService(IConfiguration config)
    {
        StripeConfiguration.ApiKey = config["StripeSettings:SecretKey"];
    }

    public async Task<AppCoupon?> GetCouponFromPromoCode(string code)
    {
        var promoService = new PromotionCodeService();

        var promoCodes = await promoService.ListAsync(
            new PromotionCodeListOptions { Code = code, Active = true }
        );

        var promoCode = promoCodes.FirstOrDefault();
        var couponId = promoCode?.Promotion?.CouponId;

        if (promoCode == null || couponId == null)
            return null;

        var coupon = await new CouponService().GetAsync(couponId);

        return new AppCoupon
        {
            Name = coupon.Name ?? promoCode.Code,
            AmountOff = coupon.AmountOff,
            PercentOff = coupon.PercentOff,
            PromotionCode = promoCode.Code,
            CouponId = coupon.Id,
        };
    }

    public async Task<long> CalculateDiscountFromAmount(
        AppCoupon appCoupon,
        long amount,
        bool removeDiscount = false
    )
    {
        if (removeDiscount)
            return 0;

        var couponService = new CouponService();
        var coupon = await couponService.GetAsync(appCoupon.CouponId);

        long discount = 0;

        if (coupon.AmountOff.HasValue)
        {
            discount = coupon.AmountOff.Value;
        }
        else if (coupon.PercentOff.HasValue)
        {
            discount = (long)
                Math.Round(amount * (coupon.PercentOff.Value / 100), MidpointRounding.AwayFromZero);
        }

        discount = Math.Min(discount, amount);

        return removeDiscount ? -discount : discount;
    }
}
