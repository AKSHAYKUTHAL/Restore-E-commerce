using System.ComponentModel.DataAnnotations;

namespace API.Entities;

/// <summary>
/// An email to send. It is saved together with what caused it, such as a paid order, and
/// sent afterwards. So a failure of the email service never stops the shop.
/// </summary>
public class EmailMessage
{
    public int Id { get; set; }

    [MaxLength(50)]
    public required string Kind { get; set; }

    [MaxLength(256)]
    public required string To { get; set; }

    [MaxLength(300)]
    public required string Subject { get; set; }
    public required string Html { get; set; }
    public required string Text { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SentAt { get; set; }
    public int Attempts { get; set; }
    public DateTime NextAttemptAt { get; set; } = DateTime.UtcNow;

    [MaxLength(500)]
    public string? LastError { get; set; }
}
