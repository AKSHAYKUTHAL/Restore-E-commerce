using System.ComponentModel.DataAnnotations;

namespace API.Entities;

/// <summary>
/// What a customer thinks of a product they bought. One for each customer and product,
/// which they can change. Admins can reply, or hide it from the shop.
/// </summary>
public class Review
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    [MaxLength(450)]
    public required string UserId { get; set; }
    public User User { get; set; } = null!;

    // 1 to 5 stars
    public int Rating { get; set; }

    [MaxLength(100)]
    public string? Title { get; set; }

    [MaxLength(2000)]
    public string? Text { get; set; }

    // How the shop shows the writer, such as "Kim L.". Kept as it was when written
    [MaxLength(100)]
    public required string Name { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // When the customer last changed it
    public DateTime? UpdatedAt { get; set; }

    // Hidden reviews don't count towards the rating. The writer still sees theirs
    public bool IsHidden { get; set; }

    // The shop's answer, shown under the review
    [MaxLength(1000)]
    public string? Reply { get; set; }
    public DateTime? RepliedAt { get; set; }
}
