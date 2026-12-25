using System.Text.RegularExpressions;
using API.Data;
using API.DTOs;
using API.Entities.OrderAggregate;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stripe;
using DiscountService = API.Services.DiscountService;

namespace API.Controllers;

/// <summary>
/// Voucher codes. They are made and kept in Stripe; the shop adds how often each was used.
/// </summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/discounts")]
public partial class AdminDiscountsController(
    IStripeClient stripe,
    StoreContext context,
    DiscountService discounts,
    ILogger<AdminDiscountsController> logger
) : ControllerBase
{
    // More than any shop needs at once, so one page of the list never takes long
    private const int MaxCodes = 500;

    [GeneratedRegex("^[A-Z0-9_-]{3,20}$")]
    private static partial Regex CodePattern();

    [HttpGet]
    public async Task<ActionResult<List<DiscountCodeDto>>> GetCodes()
    {
        var codes = new List<PromotionCode>();

        try
        {
            var options = new PromotionCodeListOptions
            {
                Limit = 100,
                Expand = ["data.promotion.coupon"],
            };

            await foreach (var code in new PromotionCodeService(stripe).ListAutoPagingAsync(options))
            {
                codes.Add(code);
                if (codes.Count == MaxCodes)
                    break;
            }
        }
        catch (Exception ex) when (ex is StripeException or HttpRequestException)
        {
            logger.LogError(ex, "Failed to load the voucher codes");
            return BadRequest("We couldn't reach Stripe to load the codes. Please try again.");
        }

        var ids = codes.Select(x => x.Id).ToList();

        var used = await context
            .Orders.Where(x =>
                x.PromotionCodeId != null
                && ids.Contains(x.PromotionCodeId)
                && x.OrderStatus != OrderStatus.PaymentFailed
            )
            .GroupBy(x => x.PromotionCodeId!)
            .Select(x => new
            {
                Id = x.Key,
                Taken = x.Count(),
                Uses = x.Count(o => o.OrderStatus != OrderStatus.Pending),
                Given = x.Sum(o => o.OrderStatus != OrderStatus.Pending ? o.Discount : 0),
            })
            .ToDictionaryAsync(x => x.Id);

        return codes
            .Select(x =>
            {
                var use = used.GetValueOrDefault(x.Id);
                return ToDto(x, x.Promotion?.Coupon, use?.Taken ?? 0, use?.Uses ?? 0, use?.Given ?? 0);
            })
            .OrderByDescending(x => x.Created)
            .ToList();
    }

    [HttpPost]
    public async Task<ActionResult<DiscountCodeDto>> CreateCode(CreateDiscountDto dto)
    {
        var code = dto.Code.Trim().ToUpperInvariant();
        var problem = Validate(dto, code);

        if (problem != null)
            return BadRequest(problem);

        Coupon? coupon = null;

        try
        {
            if (await discounts.Find(code) != null)
                return BadRequest($"There is already a code {code}");

            coupon = await new CouponService(stripe).CreateAsync(
                new CouponCreateOptions
                {
                    Name = code,
                    PercentOff = dto.PercentOff,
                    AmountOff = dto.AmountOff,
                    Currency = dto.AmountOff != null ? DiscountService.Currency : null,
                    Duration = "once",
                }
            );

            var needsRestrictions = dto.MinimumAmount > 0 || dto.FirstOrderOnly;

            var promo = await new PromotionCodeService(stripe).CreateAsync(
                new PromotionCodeCreateOptions
                {
                    Code = code,
                    Promotion = new PromotionCodePromotionOptions
                    {
                        Type = "coupon",
                        Coupon = coupon.Id,
                    },
                    ExpiresAt = dto.ExpiresAt?.ToUniversalTime(),
                    MaxRedemptions = dto.MaxUses,
                    Restrictions = needsRestrictions
                        ? new PromotionCodeRestrictionsOptions
                        {
                            MinimumAmount = dto.MinimumAmount > 0 ? dto.MinimumAmount : null,
                            MinimumAmountCurrency =
                                dto.MinimumAmount > 0 ? DiscountService.Currency : null,
                            FirstTimeTransaction = dto.FirstOrderOnly ? true : null,
                        }
                        : null,
                }
            );

            return ToDto(promo, coupon, 0, 0, 0);
        }
        catch (Exception ex) when (ex is StripeException or HttpRequestException)
        {
            logger.LogError(ex, "Failed to create the voucher code {Code}", code);

            // A coupon without its code is of no use
            if (coupon != null)
                await DeleteCoupon(coupon.Id);

            return BadRequest(StripeProblem(ex, "Stripe refused the code"));
        }
    }

    [HttpPut("{id}/active")]
    public async Task<ActionResult> SetActive(string id, DiscountActiveDto dto)
    {
        try
        {
            await new PromotionCodeService(stripe).UpdateAsync(
                id,
                new PromotionCodeUpdateOptions { Active = dto.IsActive }
            );
        }
        catch (StripeException ex) when (ex.StripeError?.Code == "resource_missing")
        {
            return NotFound();
        }
        catch (Exception ex) when (ex is StripeException or HttpRequestException)
        {
            logger.LogError(ex, "Failed to turn voucher code {Id} {State}", id, dto.IsActive ? "on" : "off");
            return BadRequest(
                StripeProblem(ex, dto.IsActive ? "Stripe can't turn it on" : "Stripe can't turn it off")
            );
        }

        return NoContent();
    }

    private static string? Validate(CreateDiscountDto dto, string code)
    {
        if (!CodePattern().IsMatch(code))
            return "Use 3 to 20 letters, numbers, - or _ for the code";

        if ((dto.PercentOff == null) == (dto.AmountOff == null))
            return "Give either a percentage or an amount off";

        if (dto.PercentOff is { } percent && (percent <= 0 || percent > 100 || percent != Math.Round(percent, 2)))
            return "The percentage must be more than 0 and at most 100";

        if (dto.AmountOff is <= 0 or > 100_000_00)
            return "The amount off must be between $0.01 and $100,000";

        if (dto.MinimumAmount is < 0 or > 100_000_00)
            return "The minimum spend must be between $0 and $100,000";

        if (dto.AmountOff != null && dto.MinimumAmount > 0 && dto.AmountOff > dto.MinimumAmount)
            return "The amount off can't be more than the minimum spend";

        if (dto.MaxUses is <= 0 or > 1_000_000)
            return "The usage limit must be between 1 and 1,000,000";

        if (dto.ExpiresAt is { } expires && expires.ToUniversalTime() <= DateTime.UtcNow.AddMinutes(5))
            return "Choose an end date in the future";

        return null;
    }

    private static DiscountCodeDto ToDto(PromotionCode promo, Coupon? coupon, int taken, int uses, long given)
    {
        var now = DateTime.UtcNow;
        var status =
            !promo.Active || coupon == null ? DiscountStatus.Off
            : promo.ExpiresAt <= now || coupon.RedeemBy <= now ? DiscountStatus.Expired
            : promo.MaxRedemptions != null && taken >= promo.MaxRedemptions ? DiscountStatus.UsedUp
            : DiscountStatus.Active;

        return new DiscountCodeDto(
            promo.Id,
            promo.Code,
            coupon?.PercentOff,
            coupon?.AmountOff,
            promo.Restrictions?.MinimumAmount,
            promo.ExpiresAt,
            promo.MaxRedemptions,
            promo.Restrictions?.FirstTimeTransaction == true,
            promo.Active,
            status,
            uses,
            given,
            promo.Created
        );
    }

    // Stripe's words for a refused request are meant for people; others may hold details
    private static string StripeProblem(Exception ex, string refused) =>
        ex is StripeException { StripeError.Type: "invalid_request_error" } stripeEx
            ? $"{refused}: {stripeEx.StripeError.Message}"
            : "We couldn't reach Stripe. Please try again.";

    private async Task DeleteCoupon(string id)
    {
        try
        {
            await new CouponService(stripe).DeleteAsync(id);
        }
        catch (Exception ex) when (ex is StripeException or HttpRequestException)
        {
            logger.LogWarning(ex, "Failed to delete the unused coupon {Id}", id);
        }
    }
}
