using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace API.Entities;

/// <summary>
/// A message in the bell of one user. Like emails, it is saved with the change that caused
/// it. Notifications that belong together, such as products running low, become one.
/// </summary>
public class Notification
{
    public int Id { get; set; }

    // Empty until it is saved: NotificationInterceptor finds who it is for
    [MaxLength(450)]
    public string UserId { get; set; } = "";
    public User? User { get; set; }

    [MaxLength(30)]
    public required string Kind { get; set; }

    [MaxLength(200)]
    public required string Title { get; set; }

    [MaxLength(500)]
    public string? Text { get; set; }

    // The page it opens, such as /orders/12
    [MaxLength(300)]
    public string? Link { get; set; }

    public int? OrderId { get; set; }

    // How many things it is about. More than 1 when several were put together
    public int Count { get; set; } = 1;

    // The names of those things, newest first, one on each line
    [MaxLength(2000)]
    public string? Items { get; set; }

    // Also changes when another thing is added to it, so it comes to the top again
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReadAt { get; set; }

    // Who it is for, before it is saved
    [NotMapped]
    public string? ForEmail { get; set; }

    [NotMapped]
    public bool ForAdmins { get; set; }
}
