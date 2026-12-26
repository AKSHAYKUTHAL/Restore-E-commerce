using System.Security.Claims;
using API.Data;
using API.Entities;
using API.RequestHelpers;
using API.Services;
using API.Services.Emails;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace API.Controllers;

/// <summary>
/// "Continue with Google". The browser goes to Google and comes back here, then to the shop:
/// signed in, or with the reason in the address, for the sign-in page to show.
/// </summary>
[ApiController]
[Route("api/account/google")]
public class GoogleSignInController(
    SignInManager<User> signInManager,
    StoreContext context,
    EmailOutbox emails,
    IConfiguration config,
    IOptions<EmailSettings> emailSettings,
    ILogger<GoogleSignInController> logger
) : ControllerBase
{
    /// <summary>Whether the sign-in pages show the button.</summary>
    [HttpGet("available")]
    public ActionResult<bool> IsAvailable() => GoogleSignIn.IsSetUp(config);

    [HttpGet]
    public ActionResult Start(string? returnUrl)
    {
        if (!GoogleSignIn.IsSetUp(config))
            return BackToShop(null, "unavailable");

        var callback = Url.Action(
            nameof(Callback),
            new { returnUrl = GoogleSignIn.SafeReturnPath(returnUrl) }
        );
        var properties = signInManager.ConfigureExternalAuthenticationProperties(
            GoogleSignIn.Scheme,
            callback
        );

        return Challenge(properties, GoogleSignIn.Scheme);
    }

    [HttpGet("callback")]
    public async Task<ActionResult> Callback(string? returnUrl, bool failed = false)
    {
        var returnPath = GoogleSignIn.SafeReturnPath(returnUrl);

        // For example "Cancel" on Google's page
        if (failed)
            return BackToShop(null, "cancelled");

        var info = await signInManager.GetExternalLoginInfoAsync();

        if (info == null)
            return BackToShop(null, "failed");

        // Only needed until the sign-in cookie is made
        await HttpContext.SignOutAsync(IdentityConstants.ExternalScheme);

        var signIn = await signInManager.ExternalLoginSignInAsync(
            info.LoginProvider,
            info.ProviderKey,
            isPersistent: true,
            bypassTwoFactor: true
        );

        if (signIn.Succeeded)
            return BackToShop(returnPath, null);

        if (signIn.IsLockedOut)
            return BackToShop(null, "locked");

        var email = info.Principal.FindFirstValue(ClaimTypes.Email)?.Trim();
        var isConfirmed = string.Equals(
            info.Principal.FindFirstValue(GoogleSignIn.EmailVerified),
            "true",
            StringComparison.OrdinalIgnoreCase
        );

        // Otherwise anyone could add someone else's email to a Google account and get in
        if (string.IsNullOrEmpty(email) || !isConfirmed)
            return BackToShop(null, "unconfirmed");

        var users = signInManager.UserManager;
        var user = await users.FindByEmailAsync(email);
        var isNew = user == null;

        if (user == null)
        {
            user = new User
            {
                UserName = email,
                Email = email,
                EmailConfirmed = true,
                FullName = Trim(info.Principal.FindFirstValue(ClaimTypes.Name), 100),
            };

            var created = await users.CreateAsync(user);

            if (!created.Succeeded)
            {
                logger.LogWarning(
                    "Google sign-in couldn't create an account: {Errors}",
                    string.Join(" ", created.Errors.Select(x => x.Code))
                );
                return BackToShop(null, "failed");
            }

            await users.AddToRoleAsync(user, "Member");
        }
        else if (await users.IsLockedOutAsync(user))
        {
            return BackToShop(null, "locked");
        }

        var linked = await users.AddLoginAsync(user, info);

        if (!linked.Succeeded)
        {
            logger.LogWarning(
                "Google sign-in couldn't link account {UserId}: {Errors}",
                user.Id,
                string.Join(" ", linked.Errors.Select(x => x.Code))
            );
            return BackToShop(null, "failed");
        }

        // Google has confirmed the email, so it is
        if (!user.EmailConfirmed)
        {
            user.EmailConfirmed = true;
            await users.UpdateAsync(user);
        }

        if (isNew)
        {
            emails.Welcome(user);
            await context.SaveChangesAsync();
        }

        await signInManager.SignInAsync(user, isPersistent: true, GoogleSignIn.Scheme);

        return BackToShop(returnPath, null);
    }

    // To the shop's page, or to the sign-in page with what went wrong
    private RedirectResult BackToShop(string? returnPath, string? problem)
    {
        var site = emailSettings.Value.SiteUrl?.TrimEnd('/') ?? "";
        var path = problem == null ? returnPath ?? "/" : $"/login?google={problem}";

        return Redirect(site + path);
    }

    private static string? Trim(string? text, int max) =>
        string.IsNullOrWhiteSpace(text) ? null
        : text.Trim().Length > max ? text.Trim()[..max]
        : text.Trim();
}
