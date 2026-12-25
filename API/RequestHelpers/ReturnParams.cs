namespace API.RequestHelpers;

public enum ReturnView
{
    All,
    Requested,
    Approved,

    // Refunded or rejected
    Done,
}

public class AdminReturnParams : PaginationParams
{
    // An order number, such as 14 or #14, or the customer
    public string? SearchTerm { get; set; }
    public ReturnView View { get; set; }
}
