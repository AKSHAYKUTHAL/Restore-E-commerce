using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace API.Entities.OrderAggregate;

// Stored as numbers, so add new ones at the end
[JsonConverter(typeof(JsonStringEnumConverter<ReturnStatus>))]
public enum ReturnStatus
{
    // Waiting for the shop
    Requested,

    // The customer can send the items back
    Approved,
    Rejected,
    Refunded,
}

[JsonConverter(typeof(JsonStringEnumConverter<ReturnReason>))]
public enum ReturnReason
{
    DoesNotFit,
    Damaged,
    NotAsDescribed,
    WrongItem,
    ChangedMind,
    Other,
}

/// <summary>
/// A customer's request to send items of a delivered order back. The shop approves or
/// rejects it, and refunds the items once they are back. An order can have several, as
/// long as each item is only returned once.
/// </summary>
public class ReturnRequest
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public List<ReturnItem> Items { get; set; } = [];
    public ReturnReason Reason { get; set; }

    [MaxLength(1000)]
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Checked on every update, so a double click can't refund twice
    [ConcurrencyCheck]
    public ReturnStatus Status { get; set; } = ReturnStatus.Requested;

    // What the shop told the customer when it decided
    [MaxLength(1000)]
    public string? Answer { get; set; }
    public DateTime? DecidedAt { get; set; }

    // Set when the refund is started, so the Stripe event knows the shop asked for it.
    // Checked on update, so two clicks can't both start one
    [ConcurrencyCheck]
    public long? RefundAmount { get; set; }
    public DateTime? RefundedAt { get; set; }
    public bool StockReturned { get; set; }
}

public class ReturnItem
{
    public int Id { get; set; }
    public int ReturnRequestId { get; set; }
    public int OrderItemId { get; set; }
    public OrderItem OrderItem { get; set; } = null!;
    public int Quantity { get; set; }
}

public static class ReturnReasons
{
    // The words customers chose from, also used in emails
    public static string Label(ReturnReason reason) =>
        reason switch
        {
            ReturnReason.DoesNotFit => "It doesn't fit",
            ReturnReason.Damaged => "It arrived damaged",
            ReturnReason.NotAsDescribed => "It isn't as described",
            ReturnReason.WrongItem => "We sent the wrong item",
            ReturnReason.ChangedMind => "Changed their mind",
            _ => "Another reason",
        };
}
