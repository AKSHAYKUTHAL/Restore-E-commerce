namespace API.Services;

/// <summary>"Continue with Google": the settings it needs and the rules it follows.</summary>
public static class GoogleSignIn
{
    public const string Scheme = "Google";

    // A claim Google adds: whether the account's email is confirmed
    public const string EmailVerified = "email_verified";

    /// <summary>Both keys of the Google Cloud client are set.</summary>
    public static bool IsSetUp(IConfiguration config) =>
        !string.IsNullOrWhiteSpace(config["Authentication:Google:ClientId"])
        && !string.IsNullOrWhiteSpace(config["Authentication:Google:ClientSecret"]);

    /// <summary>A page of this shop to go back to, never another site.</summary>
    public static string SafeReturnPath(string? returnUrl) =>
        returnUrl is { Length: > 0 and <= 500 }
        && returnUrl.StartsWith('/')
        && !returnUrl.StartsWith("//")
        && !returnUrl.StartsWith("/\\")
            ? returnUrl
            : "/";
}
