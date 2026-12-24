using System.Security.Claims;
using API.Data;
using API.DTOs;
using API.RequestHelpers;
using API.Services.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

/// <summary>The bell of the signed-in user, for customers and admins alike.</summary>
[Authorize]
public class NotificationsController(StoreContext context) : BaseApiController
{
    private string UserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new UnauthorizedAccessException();

    /// <summary>Newest first, with how many are unread.</summary>
    [HttpGet]
    public async Task<ActionResult<NotificationListDto>> GetNotifications(
        [FromQuery] NotificationParams notificationParams
    )
    {
        var mine = context.Notifications.Where(x => x.UserId == UserId);
        var unread = await mine.CountAsync(x => x.ReadAt == null);
        var shown = notificationParams.IsUnreadOnly ? mine.Where(x => x.ReadAt == null) : mine;
        var page = await PagedList<NotificationDto>.ToPagedList(
            shown
                .OrderByDescending(x => x.CreatedAt)
                .ThenByDescending(x => x.Id)
                .Select(NotificationDto.Projection),
            notificationParams.PageNumber,
            notificationParams.PageSize
        );

        return new NotificationListDto(page, page.Metadata, unread);
    }

    [HttpPost("{id:int}/read")]
    public async Task<ActionResult> MarkRead(int id)
    {
        await context
            .Notifications.Where(x => x.Id == id && x.UserId == UserId && x.ReadAt == null)
            .ExecuteUpdateAsync(x => x.SetProperty(n => n.ReadAt, DateTime.UtcNow));

        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<ActionResult> MarkAllRead()
    {
        await context
            .Notifications.Where(x => x.UserId == UserId && x.ReadAt == null)
            .ExecuteUpdateAsync(x => x.SetProperty(n => n.ReadAt, DateTime.UtcNow));

        return NoContent();
    }

    /// <summary>The kinds this user can get, and the ones they turned off.</summary>
    [HttpGet("settings")]
    public async Task<ActionResult<NotificationSettingsDto>> GetSettings()
    {
        var muted = await context
            .Users.Where(x => x.Id == UserId)
            .Select(x => x.MutedNotifications)
            .FirstOrDefaultAsync();

        return Settings(muted);
    }

    [HttpPut("settings")]
    public async Task<ActionResult<NotificationSettingsDto>> UpdateSettings(
        UpdateNotificationSettingsDto settingsDto
    )
    {
        var user = await context.Users.FirstOrDefaultAsync(x => x.Id == UserId);

        if (user == null)
            return Unauthorized();

        // Only kinds they can get, and never one that is always on
        var known = NotificationKinds.For(User.IsInRole("Admin")).Where(x => !x.IsAlwaysOn).Select(x => x.Name);
        var muted = known.Where(settingsDto.Muted.Contains).ToList();
        user.MutedNotifications = muted.Count == 0 ? null : string.Join(',', muted);
        await context.SaveChangesAsync();

        return Settings(user.MutedNotifications);
    }

    private NotificationSettingsDto Settings(string? muted)
    {
        var kinds = NotificationKinds.For(User.IsInRole("Admin")).ToList();
        return new NotificationSettingsDto(
            kinds
                .Select(x => new NotificationKindDto(x.Name, x.Label, x.Description, x.ForAdmins, x.IsAlwaysOn))
                .ToList(),
            kinds.Where(x => NotificationKinds.IsMuted(muted, x.Name)).Select(x => x.Name).ToList()
        );
    }
}
