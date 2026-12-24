using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;

namespace API.Entities;

public class User : IdentityUser
{
    // Null for accounts from before this was asked
    [MaxLength(100)]
    public string? FullName { get; set; }
    public int? AddressId { get; set; }
    public Address? Address { get; set; }

    // The kinds of notifications they turned off, separated by commas
    [MaxLength(500)]
    public string? MutedNotifications { get; set; }
}
