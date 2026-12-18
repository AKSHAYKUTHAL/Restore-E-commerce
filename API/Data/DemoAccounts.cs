using System.Security.Cryptography;
using API.Entities;
using Microsoft.AspNetCore.Identity;

namespace API.Data;

/// <summary>
/// The demo accounts and their password are public, because they are in this file. They
/// only work in development; everywhere else the admin password comes from configuration.
/// </summary>
public class DemoAccounts(UserManager<User> userManager, ILogger<DemoAccounts> logger)
{
    private const string MemberEmail = "bob@test.com";
    private const string AdminEmail = "admin@test.com";
    private const string PublicPassword = "Pa$$w0rd";

    public async Task CreateForDevelopment()
    {
        if (userManager.Users.Any())
            return;

        await Create(MemberEmail, PublicPassword, ["Member"]);
        await Create(AdminEmail, PublicPassword, ["Member", "Admin"]);
    }

    /// <summary>
    /// Makes sure nobody can sign in with the public password. The configured password, when
    /// there is one, always becomes the admin's password.
    /// </summary>
    public async Task SecureForProduction(string? adminPassword)
    {
        await BlockPublicPassword(MemberEmail);

        if (adminPassword == PublicPassword)
        {
            logger.LogCritical("AdminAccount:Password is the public demo password, so it is ignored");
            adminPassword = null;
        }

        if (string.IsNullOrEmpty(adminPassword))
        {
            if (await BlockPublicPassword(AdminEmail))
                logger.LogCritical(
                    "The admin account used a public password and was locked. Set AdminAccount:Password and restart to use it"
                );
            return;
        }

        var admin = await userManager.FindByEmailAsync(AdminEmail);

        if (admin == null)
            await Create(AdminEmail, adminPassword, ["Member", "Admin"]);
        else if (!await userManager.CheckPasswordAsync(admin, adminPassword))
        {
            // If the new password is too weak, the public one must still stop working
            if (!await SetPassword(admin, adminPassword))
                await BlockPublicPassword(AdminEmail);
        }
    }

    private async Task<bool> BlockPublicPassword(string email)
    {
        var user = await userManager.FindByEmailAsync(email);

        if (user == null || !await userManager.CheckPasswordAsync(user, PublicPassword))
            return false;

        // Random and never shown, with the kinds of character the password rules ask for
        var random = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        return await SetPassword(user, $"{random}aA1!");
    }

    private async Task<bool> SetPassword(User user, string password)
    {
        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        return Succeeded(
            await userManager.ResetPasswordAsync(user, token, password),
            $"change the password of {user.Email}"
        );
    }

    private async Task Create(string email, string password, string[] roles)
    {
        var user = new User { UserName = email, Email = email };

        if (Succeeded(await userManager.CreateAsync(user, password), $"create {email}"))
            await userManager.AddToRolesAsync(user, roles);
    }

    private bool Succeeded(IdentityResult result, string action)
    {
        if (!result.Succeeded)
            logger.LogError(
                "Failed to {Action}: {Errors}",
                action,
                string.Join(" ", result.Errors.Select(x => x.Description))
            );

        return result.Succeeded;
    }
}
