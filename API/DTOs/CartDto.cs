using System;
using API.Entities;

namespace API.DTOs;

public class CartDto
{
    public required string CartId { get; set; }
    public List<CartItemDto> Items { get; set; } = [];
    public string? ClientSecret { get; set; }
    public string? PaymentIntentId { get; set; }
    public AppCoupon? Coupon { get; set; }

    // Only set when checkout starts or refreshes:
    // a voucher that was just taken off because it no longer works
    public string? RemovedVoucher { get; set; }

    // the order this cart was already paid with, for example in another tab
    public int? PaidOrderId { get; set; }
}
