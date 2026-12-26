using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class LoginDto
{
    [Required]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    // Without it, closing the browser signs the customer out
    public bool RememberMe { get; set; }
}

public class RegisterDto
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string Password { get; set; } = string.Empty;
    public bool RememberMe { get; set; }
}

public class ForgotPasswordDto
{
    [Required]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;
}

public class ResetPasswordDto
{
    [Required]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Token { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string NewPassword { get; set; } = string.Empty;
}

public class UpdateProfileDto
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;
}

public class ChangePasswordDto
{
    // Empty for accounts that only sign in with Google
    public string CurrentPassword { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string NewPassword { get; set; } = string.Empty;
}
