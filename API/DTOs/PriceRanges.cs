using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

/// <summary>What shoppers can be asked to pay, in cents.</summary>
public class PriceRangeAttribute : RangeAttribute
{
    public PriceRangeAttribute()
        : base(100, 10_000_000) => ErrorMessage = "Price must be between $1 and $100000";
}

/// <summary>What the shop can pay for a product, in cents.</summary>
public class CostPriceRangeAttribute : RangeAttribute
{
    public CostPriceRangeAttribute()
        : base(0, 10_000_000) => ErrorMessage = "CostPrice must be between $0 and $100000";
}
