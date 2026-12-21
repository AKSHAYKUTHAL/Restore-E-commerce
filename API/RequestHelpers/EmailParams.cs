namespace API.RequestHelpers;

public enum EmailGrouping
{
    Order,
    Customer,
    Kind,
    Day,
}

public enum EmailState
{
    All,
    // Waiting for the first try, or kept because no email service is set up
    Unsent,
    Retrying,
    Failed,
}

public class EmailParams : PaginationParams
{
    public EmailGrouping By { get; set; } = EmailGrouping.Order;

    // Only the emails of this group. Empty means every email
    public string? Key { get; set; }
    public string? SearchTerm { get; set; }
    public EmailState State { get; set; } = EmailState.All;

    // Minutes to add to UTC to get the admin's time, so days start at their midnight
    public int Offset { get; set; }
}
