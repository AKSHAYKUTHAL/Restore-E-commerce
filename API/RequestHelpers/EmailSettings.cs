namespace API.RequestHelpers;

/// <summary>Without an API key, emails are only kept, and admins can read them.</summary>
public class EmailSettings
{
    public string? BrevoApiKey { get; set; }

    // An address that Brevo has confirmed
    public string? FromAddress { get; set; }
    public string FromName { get; set; } = "Re-Store";

    // Gets new orders. Without one, every admin does
    public string? AdminAddress { get; set; }

    // Where links in emails go. Without one, the address the request came to
    public string? SiteUrl { get; set; }

    public bool CanSend => !string.IsNullOrEmpty(BrevoApiKey) && !string.IsNullOrEmpty(FromAddress);
}
