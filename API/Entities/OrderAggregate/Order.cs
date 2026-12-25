using System.ComponentModel.DataAnnotations;

namespace API.Entities.OrderAggregate;

public class Order
{
    public int Id { get; set; }
    public required string BuyerEmail { get; set; }
    public required ShippingAddress ShippingAddress { get; set; }
    public DateTime OrderDate { get; set; } = DateTime.UtcNow;
    public List<OrderItem> OrderItems { get; set; } = [];
    public long Subtotal { get; set; }
    public long DeliveryFee { get; set; }
    public long Discount { get; set; }

    // The voucher used, so the shop can count each code's uses
    [MaxLength(50)]
    public string? PromotionCode { get; set; }

    [MaxLength(255)]
    public string? PromotionCodeId { get; set; }
    public required string PaymentIntentId { get; set; }

    // Checked on every update, so two changes at the same time can't both move the stock
    [ConcurrencyCheck]
    public OrderStatus OrderStatus { get; set; } = OrderStatus.Pending;
    public required PaymentSummary PaymentSummary { get; set; }

    [MaxLength(60)]
    public string? Carrier { get; set; }

    [MaxLength(100)]
    public string? TrackingNumber { get; set; }
    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? RefundedAt { get; set; }

    // For refunded orders, because a shipped parcel may come back later or never
    [ConcurrencyCheck]
    public bool StockReturned { get; set; }

    // Given back for returned items. A refund of the whole order only gives back the rest.
    // Checked on update, so two refunds at the same time can't both count from the same amount
    [ConcurrencyCheck]
    public long ReturnedAmount { get; set; }
    public List<ReturnRequest> Returns { get; set; } = [];

    public long GetTotal()
    {
        return Subtotal + DeliveryFee - Discount;
    }
}
