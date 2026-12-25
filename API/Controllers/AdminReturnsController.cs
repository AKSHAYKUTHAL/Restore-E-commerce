using API.Data;
using API.DTOs;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.RequestHelpers;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

/// <summary>Return requests of every customer, to approve, refuse or refund.</summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/returns")]
public class AdminReturnsController(StoreContext context, ReturnsService returns) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AdminReturnListDto>> GetReturns(
        [FromQuery] AdminReturnParams returnParams
    )
    {
        var matching = Search(context.Returns.AsNoTracking(), returnParams.SearchTerm);

        var counts = await matching
            .GroupBy(_ => 1)
            .Select(x => new ReturnCountsDto(
                x.Count(),
                x.Count(r => r.Status == ReturnStatus.Requested),
                x.Count(r => r.Status == ReturnStatus.Approved),
                x.Count(r => r.Status == ReturnStatus.Refunded || r.Status == ReturnStatus.Rejected)
            ))
            .FirstOrDefaultAsync() ?? new ReturnCountsDto(0, 0, 0, 0);

        var shown = returnParams.View switch
        {
            ReturnView.Requested => matching.Where(x => x.Status == ReturnStatus.Requested),
            ReturnView.Approved => matching.Where(x => x.Status == ReturnStatus.Approved),
            ReturnView.Done => matching.Where(x =>
                x.Status == ReturnStatus.Refunded || x.Status == ReturnStatus.Rejected
            ),
            _ => matching,
        };

        // Waiting ones oldest first, as they were asked. Finished ones newest first
        var sorted = returnParams.View is ReturnView.Requested or ReturnView.Approved
            ? shown.OrderBy(x => x.Id)
            : shown.OrderByDescending(x => x.Id);

        var page = await PagedList<ReturnRequest>.ToPagedList(
            sorted
                .Include(x => x.Order)
                .Include(x => x.Items)
                .ThenInclude(x => x.OrderItem)
                .AsSplitQuery(),
            returnParams.PageNumber,
            returnParams.PageSize
        );

        return new AdminReturnListDto(
            [
                .. page.Select(x => new AdminReturnDto(
                    ReturnRules.ToDto(x, x.Order),
                    x.Order.BuyerEmail,
                    x.Order.ShippingAddress.Name,
                    x.Order.GetTotal()
                )),
            ],
            page.Metadata,
            counts
        );
    }

    [HttpPut("{id:int}/approve")]
    public async Task<ActionResult> Approve(int id, ReturnAnswerDto answer) =>
        ToResult(await returns.Approve(id, answer.Answer));

    [HttpPut("{id:int}/reject")]
    public async Task<ActionResult> Reject(int id, ReturnAnswerDto answer) =>
        ToResult(await returns.Reject(id, answer.Answer));

    [HttpPost("{id:int}/refund")]
    public async Task<ActionResult> Refund(int id, ReturnRefundDto refund) =>
        ToResult(await returns.Refund(id, refund.ReturnStock, User.GetUsername()));

    private ActionResult ToResult(string? error) => error == null ? NoContent() : BadRequest(error);

    // By order number, such as "14" or "#14", or by the customer
    private static IQueryable<ReturnRequest> Search(IQueryable<ReturnRequest> query, string? searchTerm)
    {
        if (string.IsNullOrWhiteSpace(searchTerm))
            return query;

        var term = searchTerm.Trim().ToLower();

        if (int.TryParse(term.TrimStart('#'), out var id))
            return query.Where(x => x.OrderId == id);

        return query.Where(x =>
            x.Order.BuyerEmail.ToLower().Contains(term)
            || x.Order.ShippingAddress.Name.ToLower().Contains(term)
        );
    }
}
