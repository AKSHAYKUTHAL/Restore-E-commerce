using System.ComponentModel.DataAnnotations;
using API.Entities.OrderAggregate;

namespace API.Entities;

/// <summary>One change to the stock of a product. Never edited or removed afterwards.</summary>
public class StockChange
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public DateTime Date { get; set; } = DateTime.UtcNow;

    // How many were added, or removed when below 0
    public int Change { get; set; }
    public int StockAfter { get; set; }
    public StockReason Reason { get; set; }

    // Only for changes that an order caused
    public int? OrderId { get; set; }
    public Order? Order { get; set; }

    // The admin's email. Null for changes that customers or Stripe caused
    [MaxLength(256)]
    public string? ChangedBy { get; set; }
}
