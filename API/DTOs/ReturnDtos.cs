using System.ComponentModel.DataAnnotations;
using API.Entities.OrderAggregate;
using API.RequestHelpers;

namespace API.DTOs;

public record ReturnItemDto(
    int OrderItemId,
    int ProductId,
    string Name,
    string PictureUrl,
    long Price,
    int Quantity
);

/// <param name="Refund">What was refunded, or for open returns what the refund will be</param>
public record ReturnDto(
    int Id,
    int OrderId,
    DateTime CreatedAt,
    ReturnStatus Status,
    ReturnReason Reason,
    string? Note,
    string? Answer,
    DateTime? DecidedAt,
    long Refund,
    DateTime? RefundedAt,
    bool StockReturned,
    List<ReturnItemDto> Items
);

/// <param name="ReturnUntil">The last moment to ask, or null when the order hasn't arrived</param>
/// <param name="Returnable">How many of each order item can still be sent back</param>
public record OrderReturnsDto(
    List<ReturnDto> Returns,
    DateTime? ReturnUntil,
    bool CanReturn,
    Dictionary<int, int> Returnable
);

public record ReturnItemInputDto([Range(1, int.MaxValue)] int OrderItemId, [Range(1, 1000)] int Quantity);

public class CreateReturnDto
{
    [Required, MinLength(1), MaxLength(50)]
    public List<ReturnItemInputDto> Items { get; set; } = [];

    public ReturnReason Reason { get; set; }

    [MaxLength(1000)]
    public string? Note { get; set; }
}

public record AdminReturnDto(ReturnDto Return, string BuyerEmail, string CustomerName, long OrderTotal);

public record ReturnCountsDto(int All, int Requested, int Approved, int Done);

public record AdminReturnListDto(
    List<AdminReturnDto> Items,
    PaginationMetadata Pagination,
    ReturnCountsDto Counts
);

public class ReturnAnswerDto
{
    [MaxLength(1000)]
    public string? Answer { get; set; }
}

public record ReturnRefundDto(bool ReturnStock);

public record StockAlertDto(bool IsWaiting);
