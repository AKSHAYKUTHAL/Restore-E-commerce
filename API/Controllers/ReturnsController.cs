using API.DTOs;
using API.Extensions;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

/// <summary>A customer's returns for one of their orders.</summary>
[ApiController]
[Authorize]
[Route("api/orders/{orderId:int}/returns")]
public class ReturnsController(ReturnsService returns) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<OrderReturnsDto>> GetReturns(int orderId) =>
        await returns.GetForOrder(orderId, User.GetUsername()) is { } result
            ? result
            : NotFound();

    [HttpPost]
    public async Task<ActionResult<ReturnDto>> CreateReturn(int orderId, CreateReturnDto input)
    {
        var (request, error) = await returns.Create(orderId, User.GetUsername(), input);
        return request == null ? BadRequest(error) : request;
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult> CancelReturn(int orderId, int id) =>
        await returns.Cancel(orderId, id, User.GetUsername()) is { } error
            ? BadRequest(error)
            : NoContent();
}
