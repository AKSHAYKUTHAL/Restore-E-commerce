using System.Linq.Expressions;
using API.Entities;
using API.RequestHelpers;

namespace API.DTOs;

public record NotificationDto(
    int Id,
    string Kind,
    string Title,
    string? Text,
    string? Link,
    int Count,
    DateTime CreatedAt,
    bool IsRead
)
{
    public static readonly Expression<Func<Notification, NotificationDto>> Projection = x =>
        new NotificationDto(
            x.Id,
            x.Kind,
            x.Title,
            x.Text,
            x.Link,
            x.Count,
            x.CreatedAt,
            x.ReadAt != null
        );

    private static readonly Func<Notification, NotificationDto> FromEntity = Projection.Compile();

    public static NotificationDto From(Notification notification) => FromEntity(notification);
}

public record NotificationListDto(
    List<NotificationDto> Items,
    PaginationMetadata Pagination,
    int Unread
);

public record NotificationKindDto(
    string Name,
    string Label,
    string Description,
    bool ForAdmins,
    bool IsAlwaysOn
);

public record NotificationSettingsDto(List<NotificationKindDto> Kinds, List<string> Muted);

public class UpdateNotificationSettingsDto
{
    public List<string> Muted { get; set; } = [];
}
