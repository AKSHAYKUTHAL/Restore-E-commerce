using System.Security.Claims;
using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

/// <summary>
/// "Email me when it's back" for sold-out products. NotificationInterceptor sends the email
/// when stock comes back, whatever brought it back.
/// </summary>
[ApiController]
[Authorize]
[Route("api/products/{productId:int}/stock-alert")]
public class StockAlertsController(StoreContext context) : ControllerBase
{
    private string UserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new UnauthorizedAccessException();

    [HttpGet]
    public async Task<ActionResult<StockAlertDto>> GetAlert(int productId) =>
        new StockAlertDto(
            await context.StockAlerts.AnyAsync(x =>
                x.ProductId == productId && x.UserId == UserId && x.NotifiedAt == null
            )
        );

    [HttpPut]
    public async Task<ActionResult<StockAlertDto>> CreateAlert(int productId)
    {
        var product = await context
            .Products.InShop(DateTime.UtcNow)
            .Where(x => x.Id == productId)
            .Select(x => new { x.QuantityInStock })
            .FirstOrDefaultAsync();

        if (product == null)
            return NotFound();

        if (product.QuantityInStock > 0)
            return BadRequest("Good news: it's in stock now");

        var alert = await context.StockAlerts.FirstOrDefaultAsync(x =>
            x.ProductId == productId && x.UserId == UserId
        );

        if (alert == null)
            context.StockAlerts.Add(new StockAlert { ProductId = productId, UserId = UserId });
        else if (alert.NotifiedAt != null)
        {
            // Asked before, and it sold out again: wait for the next time
            alert.NotifiedAt = null;
            alert.CreatedAt = DateTime.UtcNow;
        }

        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // A second click at the same time already saved it
        }

        return new StockAlertDto(true);
    }

    [HttpDelete]
    public async Task<ActionResult<StockAlertDto>> DeleteAlert(int productId)
    {
        await context
            .StockAlerts.Where(x => x.ProductId == productId && x.UserId == UserId)
            .ExecuteDeleteAsync();

        return new StockAlertDto(false);
    }
}
