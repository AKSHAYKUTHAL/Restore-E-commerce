using System.ComponentModel.DataAnnotations;
using API.Entities.OrderAggregate;

namespace API.RequestHelpers;

public enum ProductView
{
    All,
    Sale,
    Draft,
    Low,
    Out,
    NoCost,
    Deleted,
}

public class AdminProductParams : ProductParams
{
    public ProductView View { get; set; }
}

public class AdminOrderParams : PaginationParams
{
    public string? SearchTerm { get; set; }
    public OrderStatus? Status { get; set; }

    // Every status that isn't paid as it should be
    public bool Problems { get; set; }

    [Range(1, 3650)]
    public int? Days { get; set; }
}
