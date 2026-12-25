using System.ComponentModel.DataAnnotations;
using API.RequestHelpers;

namespace API.DTOs;

public record ReviewDto(
    int Id,
    int Rating,
    string? Title,
    string? Text,
    string Name,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    string? Reply,
    DateTime? RepliedAt,
    bool IsHidden,
    bool IsMine
);

/// <param name="Counts">How many reviews gave 1, 2, 3, 4 and 5 stars, in that order</param>
public record ReviewSummaryDto(double? Average, int Count, int[] Counts);

/// <param name="Mine">The review of the signed-in customer, also when it is hidden</param>
/// <param name="CanReview">Signed in, bought it, and hasn't reviewed it yet</param>
public record ReviewListDto(
    List<ReviewDto> Items,
    PaginationMetadata Pagination,
    ReviewSummaryDto Summary,
    ReviewDto? Mine,
    bool CanReview
);

public class ReviewInputDto
{
    [Range(1, 5, ErrorMessage = "Choose 1 to 5 stars")]
    public int Rating { get; set; }

    [MaxLength(100)]
    public string? Title { get; set; }

    [MaxLength(2000)]
    public string? Text { get; set; }
}

public record AdminReviewDto(
    int Id,
    int ProductId,
    string ProductName,
    string PictureUrl,
    int Rating,
    string? Title,
    string? Text,
    string Name,
    string? Email,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    bool IsHidden,
    string? Reply,
    DateTime? RepliedAt
);

/// <param name="Counts">Of every review, whatever the filters</param>
public record AdminReviewListDto(
    List<AdminReviewDto> Items,
    PaginationMetadata Pagination,
    AdminReviewCountsDto Counts
);

public record AdminReviewCountsDto(int All, int NoReply, int Hidden);

public class ReviewReplyDto
{
    // Empty takes the reply away
    [MaxLength(1000)]
    public string? Reply { get; set; }
}

public class ReviewHiddenDto
{
    public bool IsHidden { get; set; }
}
