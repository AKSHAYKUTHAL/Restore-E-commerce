using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace API.Services.Notifications;

/// <summary>
/// Keeps a connection open to every signed-in page, so new notifications show at once.
/// It only sends: nothing here reads the database, so an idle page lets the database sleep.
/// </summary>
[Authorize]
public class NotificationHub : Hub
{
    // The message with the new or changed notifications of the user
    public const string Method = "notifications";
}
