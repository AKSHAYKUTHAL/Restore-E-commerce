using System.Text.Json.Serialization;

namespace API.DTOs;

[JsonConverter(typeof(JsonStringEnumConverter<DiscountStatus>))]
public enum DiscountStatus
{
    Active,
    Off,
    Expired,
    UsedUp,
}

/// <summary>A voucher code from Stripe, with what the shop counted of its use.</summary>
public record DiscountCodeDto(
    string Id,
    string Code,
    decimal? PercentOff,
    long? AmountOff,
    long? MinimumAmount,
    DateTime? ExpiresAt,
    long? MaxUses,
    bool FirstOrderOnly,
    bool IsActive,
    DiscountStatus Status,
    // Paid orders
    int Uses,
    long DiscountGiven,
    DateTime Created
);

/// <summary>A new code. Give either a percentage or an amount in cents.</summary>
public class CreateDiscountDto
{
    public string Code { get; set; } = "";
    public decimal? PercentOff { get; set; }
    public long? AmountOff { get; set; }
    public long? MinimumAmount { get; set; }

    // The last moment it works
    public DateTime? ExpiresAt { get; set; }
    public long? MaxUses { get; set; }
    public bool FirstOrderOnly { get; set; }
}

public record DiscountActiveDto(bool IsActive);
