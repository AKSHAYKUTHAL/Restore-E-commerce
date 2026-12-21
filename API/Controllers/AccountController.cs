using API.DTOs;
using API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

public class AccountController(SignInManager<User> signInManager) : BaseApiController
{
    private const string TooManyTries = "Too many tries. Please wait 5 minutes and try again.";

    [HttpPost("login")]
    public async Task<ActionResult> Login(LoginDto loginDto)
    {
        // The user name of every account is its email
        var result = await signInManager.PasswordSignInAsync(
            loginDto.Email.Trim(),
            loginDto.Password,
            loginDto.RememberMe,
            lockoutOnFailure: true
        );

        if (result.Succeeded)
            return NoContent();

        return Unauthorized(
            result.IsLockedOut ? TooManyTries : "The email or the password is wrong."
        );
    }

    /// <summary>Creates an account and signs in to it.</summary>
    [HttpPost("register")]
    public async Task<ActionResult> RegisterUser(RegisterDto registerDto)
    {
        var email = registerDto.Email.Trim();
        var user = new User
        {
            UserName = email,
            Email = email,
            FullName = registerDto.Name.Trim(),
        };

        var result = await signInManager.UserManager.CreateAsync(user, registerDto.Password);

        if (!result.Succeeded)
            return BadRequest(
                result.Errors.Any(x => x.Code is "DuplicateUserName" or "DuplicateEmail")
                    ? "There is already an account with this email. Sign in instead."
                    : Describe(result)
            );

        await signInManager.UserManager.AddToRoleAsync(user, "Member");
        await signInManager.SignInAsync(user, registerDto.RememberMe);

        return NoContent();
    }

    [HttpGet("user-info")]
    public async Task<ActionResult> GetUserInfo()
    {
        if (User.Identity?.IsAuthenticated == false)
            return NoContent();

        var user = await signInManager.UserManager.GetUserAsync(User);

        if (user == null)
            return Unauthorized();

        var roles = await signInManager.UserManager.GetRolesAsync(user);

        return Ok(
            new
            {
                user.Email,
                user.UserName,
                Name = user.FullName,
                Roles = roles,
            }
        );
    }

    [HttpPost("logout")]
    public async Task<ActionResult> Logout()
    {
        await signInManager.SignOutAsync();

        return NoContent();
    }

    [Authorize]
    [HttpPut("profile")]
    public async Task<ActionResult> UpdateProfile(UpdateProfileDto profileDto)
    {
        var user = await signInManager.UserManager.GetUserAsync(User);

        if (user == null)
            return Unauthorized();

        user.FullName = profileDto.Name.Trim();

        var result = await signInManager.UserManager.UpdateAsync(user);

        return result.Succeeded ? NoContent() : BadRequest(Describe(result));
    }

    /// <summary>
    /// Changes the password and stays signed in here. Other devices are signed out within
    /// half an hour.
    /// </summary>
    [Authorize]
    [HttpPut("password")]
    public async Task<ActionResult> ChangePassword(ChangePasswordDto passwordDto)
    {
        var user = await signInManager.UserManager.GetUserAsync(User);

        if (user == null)
            return Unauthorized();

        // Counts wrong tries, so someone at an open computer can't keep guessing
        var check = await signInManager.CheckPasswordSignInAsync(
            user,
            passwordDto.CurrentPassword,
            lockoutOnFailure: true
        );

        if (!check.Succeeded)
            return BadRequest(
                check.IsLockedOut ? TooManyTries : "Your current password is wrong."
            );

        var result = await signInManager.UserManager.ChangePasswordAsync(
            user,
            passwordDto.CurrentPassword,
            passwordDto.NewPassword
        );

        if (!result.Succeeded)
            return BadRequest(Describe(result));

        await signInManager.RefreshSignInAsync(user);

        return NoContent();
    }

    [Authorize]
    [HttpPost("address")]
    public async Task<ActionResult<Address>> CreateOrUpdateAddress(Address address)
    {
        var user = await signInManager
            .UserManager.Users.Include(x => x.Address)
            .FirstOrDefaultAsync(x => x.UserName == User.Identity!.Name);

        if (user == null)
            return Unauthorized();

        user.Address = address;

        var result = await signInManager.UserManager.UpdateAsync(user);

        if (!result.Succeeded)
            return BadRequest("Problem updating user address");

        return Ok(user.Address);
    }

    [Authorize]
    [HttpGet("address")]
    public async Task<ActionResult<Address>> GetSavedAddress()
    {
        var address = await signInManager
            .UserManager.Users.Where(x => x.UserName == User.Identity!.Name)
            .Select(x => x.Address)
            .FirstOrDefaultAsync();

        if (address == null)
            return NoContent();

        return address;
    }

    private static string Describe(IdentityResult result) =>
        string.Join(" ", result.Errors.Select(x => x.Description));
}
