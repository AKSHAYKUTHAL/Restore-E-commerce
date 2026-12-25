using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace API.Entities;

/// <summary>
/// A voucher on a cart, copied from Stripe when it was applied. Stripe can't change a code's
/// discount or rules later, so the copy stays right.
/// </summary>
[Owned]
public class AppCoupon
{
    public required string Name { get; set; }
    public long? AmountOff { get; set; }

    [Precision(5, 2)] // 5 digits total, 2 after the decimal point (0.00 - 100.00)
    public decimal? PercentOff { get; set; }

    public required string PromotionCode { get; set; }
    public required string CouponId { get; set; }

    // Missing on carts that got their voucher before these were kept
    [MaxLength(255)]
    public string? PromotionCodeId { get; set; }

    // The subtotal needed for the discount. Below it the voucher stays, without a discount
    public long? MinimumAmount { get; set; }

    // How many orders may use the code, counted by the shop: Stripe only counts its own checkout
    public long? MaxRedemptions { get; set; }
}
