namespace API.RequestHelpers;

public enum ReviewOrder
{
    Newest,
    Highest,
    Lowest,
}

public class ReviewParams : PaginationParams
{
    public ReviewOrder OrderBy { get; set; }

    // Only reviews with this many stars
    public int? Stars { get; set; }
}

public enum ReviewState
{
    All,
    NoReply,
    Hidden,
}

public class AdminReviewParams : PaginationParams
{
    public string? SearchTerm { get; set; }
    public int? Stars { get; set; }
    public ReviewState State { get; set; }
}
