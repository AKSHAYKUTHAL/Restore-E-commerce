using API.Data;
using API.Entities;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.Services.Emails;
using Microsoft.EntityFrameworkCore;
using Stripe;

namespace API.Services;

/// <summary>A voucher that can go on a cart, or why it can't.</summary>
public record VoucherResult(AppCoupon? Coupon, string? Problem);

/// <summary>
/// Voucher codes live in Stripe, as promotion codes. The shop applies them to the amount it
/// charges itself, so Stripe never sees them used: the shop checks the expiry date, the
/// usage limit, the minimum spend and "first order only" against its own orders.
/// </summary>
public class DiscountService(IStripeClient stripe, StoreContext context)
{
    public const string Currency = "usd";

    /// <summary>
    /// The active code and its coupon, or null when the code is unknown, turned off or its
    /// coupon is deleted. Codes are found whatever the case they are typed in.
    /// </summary>
    public async Task<(PromotionCode Promo, Coupon Coupon)?> Find(string code)
    {
        code = code.Trim();

        if (code.Length == 0 || code.Length > 50)
            return null;

        var promo = await FindActive(code);

        if (promo == null && code.ToUpperInvariant() != code)
            promo = await FindActive(code.ToUpperInvariant());

        var couponId = promo?.Promotion?.CouponId;

        if (promo == null || couponId == null)
            return null;

        try
        {
            return (promo, await new CouponService(stripe).GetAsync(couponId));
        }
        catch (StripeException ex) when (ex.StripeError?.Code == "resource_missing")
        {
            return null;
        }
    }

    /// <summary>The voucher for a cart, or why it can't be used.</summary>
    public async Task<VoucherResult> GetVoucher(string code, Cart cart, string? buyerEmail)
    {
        var found = await Find(code);

        if (found == null)
            return new(null, "Invalid coupon code");

        var (promo, coupon) = found.Value;

        var voucher = new AppCoupon
        {
            Name = coupon.Name ?? promo.Code,
            AmountOff = coupon.AmountOff,
            PercentOff = coupon.PercentOff,
            PromotionCode = promo.Code,
            CouponId = coupon.Id,
            PromotionCodeId = promo.Id,
            MinimumAmount = promo.Restrictions?.MinimumAmount,
            MaxRedemptions = promo.MaxRedemptions,
        };

        var subtotal = cart.Items.Sum(x => x.Quantity * x.Product.GetPrice(DateTime.UtcNow));

        if (subtotal < (voucher.MinimumAmount ?? 0))
            return new(
                null,
                $"Spend {EmailLayout.Money(voucher.MinimumAmount!.Value)} or more to use {promo.Code}"
            );

        var problem = await FindProblem(promo, coupon, cart, buyerEmail);

        return problem == null ? new(voucher, null) : new(null, problem);
    }

    /// <summary>
    /// Why the cart's voucher can't be used any more, or null while it still can. Going below
    /// the minimum spend isn't a problem: the voucher stays, without a discount.
    /// </summary>
    public async Task<string?> Recheck(Cart cart, string? buyerEmail)
    {
        if (cart.Coupon == null)
            return null;

        var found = await Find(cart.Coupon.PromotionCode);

        // A code can be made again for a different discount
        if (found == null || found.Value.Coupon.Id != cart.Coupon.CouponId)
            return "Invalid coupon code";

        return await FindProblem(found.Value.Promo, found.Value.Coupon, cart, buyerEmail);
    }

    private async Task<string?> FindProblem(
        PromotionCode promo,
        Coupon coupon,
        Cart cart,
        string? buyerEmail
    )
    {
        var now = DateTime.UtcNow;

        if (promo.ExpiresAt <= now || coupon.RedeemBy <= now)
            return $"{promo.Code} has expired";

        if (
            promo.MaxRedemptions != null
            && await CountUses(context, promo.Id, cart.PaymentIntentId) >= promo.MaxRedemptions
        )
            return $"{promo.Code} has been used up";

        if (promo.Restrictions?.FirstTimeTransaction == true)
        {
            if (buyerEmail == null)
                return $"Sign in to use {promo.Code}";

            var hasOrdered = await context.Orders.AnyAsync(x =>
                x.BuyerEmail == buyerEmail
                && x.OrderStatus != OrderStatus.Pending
                && x.OrderStatus != OrderStatus.PaymentFailed
            );

            if (hasOrdered)
                return $"{promo.Code} is only for a first order";
        }

        return null;
    }

    /// <summary>
    /// Orders that took a use of a code: paid ones, and ones waiting for payment. The order
    /// of the payment being placed doesn't count, so placing it again doesn't use the code up.
    /// </summary>
    public static Task<int> CountUses(
        StoreContext context,
        string promotionCodeId,
        string? exceptPaymentIntentId
    ) =>
        context.Orders.CountAsync(x =>
            x.PromotionCodeId == promotionCodeId
            && x.OrderStatus != OrderStatus.PaymentFailed
            && x.PaymentIntentId != exceptPaymentIntentId
        );

    private async Task<PromotionCode?> FindActive(string code)
    {
        var promoCodes = await new PromotionCodeService(stripe).ListAsync(
            new PromotionCodeListOptions { Code = code, Active = true }
        );

        return promoCodes.FirstOrDefault();
    }

    // Uses the saved values: Stripe doesn't allow a coupon's discount to be changed
    public static long CalculateDiscount(AppCoupon? coupon, long amount)
    {
        if (coupon == null || amount < (coupon.MinimumAmount ?? 0))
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
