using System.ComponentModel.DataAnnotations;

namespace API.Entities;

/// <summary>
/// A customer who wants to hear when a sold-out product is back. One for each customer and
/// product. Kept after the email, so admins can see how many people waited.
/// </summary>
public class StockAlert
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    [MaxLength(450)]
    public required string UserId { get; set; }
    public User User { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Null while they are still waiting
    public DateTime? NotifiedAt { get; set; }
}
