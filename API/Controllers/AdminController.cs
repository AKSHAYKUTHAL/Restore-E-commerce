using API.Data;
using API.DTOs;
using API.Entities.OrderAggregate;
using API.Extensions;
using API.RequestHelpers;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stripe;

namespace API.Controllers;

/// <summary>
/// What the admin pages show, and changes to orders. Changes to products are in
/// ProductsController.
/// </summary>
[Authorize(Roles = "Admin")]
public class AdminController(
    StoreContext context,
    AnalyticsService analytics,
    OrdersService orders,
    PaymentsService payments,
    ILogger<AdminController> logger
) : BaseApiController
{
    [HttpGet("analytics")]
    public async Task<ActionResult<AnalyticsDto>> GetAnalytics(
        [FromQuery] AnalyticsPeriod period
    ) => await analytics.GetOverview(period);

    [HttpGet("analytics/products")]
    public async Task<ActionResult<ProductAnalyticsDto>> GetProductAnalytics(
        [FromQuery] AnalyticsPeriod period
    ) => await analytics.GetProducts(period);

    [HttpGet("analytics/customers")]
    public async Task<ActionResult<CustomerAnalyticsDto>> GetCustomerAnalytics(
        [FromQuery] AnalyticsPeriod period
    ) => await analytics.GetCustomers(period);

    [HttpGet("attention")]
    public async Task<ActionResult<AttentionDto>> GetAttention() => await analytics.GetAttention();

    [HttpGet("products")]
    public async Task<ActionResult<AdminProductsDto>> GetProducts(
        [FromQuery] AdminProductParams productParams
    )
    {
        var matching = context
            .Products.AsNoTracking()
            .Search(productParams.SearchTerm)
            .Filter(productParams.Brands, productParams.Types);

        var available = matching.NotDeleted();

        var counts = new ProductCountsDto(
            await available.CountAsync(),
            await available.LowStock().CountAsync(),
            await available.OutOfStock().CountAsync(),
            await available.WithoutCost().CountAsync(),
            await matching.CountAsync(x => x.IsDeleted)
        );

        var page = await PagedList<AdminProductDto>.ToPagedList(
            matching.InView(productParams.View).Sort(productParams.OrderBy).ProjectToAdminDto(),
            productParams.PageNumber,
            productParams.PageSize
        );

        return new AdminProductsDto(page, page.Metadata, counts);
    }

    // Every page at once, for spreadsheets and for changing many products together
    [HttpGet("products/all")]
    public async Task<ActionResult<List<AdminProductDto>>> GetAllProducts(
        [FromQuery] AdminProductParams productParams
    ) =>
        await context
            .Products.AsNoTracking()
            .Search(productParams.SearchTerm)
            .Filter(productParams.Brands, productParams.Types)
            .InView(productParams.View)
            .Sort(productParams.OrderBy)
            .ProjectToAdminDto()
            .ToListAsync();

    [HttpGet("products/{id:int}/stock-history")]
    public async Task<ActionResult<StockHistoryDto>> GetStockHistory(
        int id,
        [FromQuery] PaginationParams pages
    )
    {
        var page = await PagedList<StockChangeDto>.ToPagedList(
            context
                .StockChanges.Where(x => x.ProductId == id)
                .OrderByDescending(x => x.Id)
                .Select(x => new StockChangeDto(
                    x.Id,
                    x.Date,
                    x.Change,
                    x.StockAfter,
                    x.Reason,
                    x.OrderId,
                    x.ChangedBy
                )),
            pages.PageNumber,
            pages.PageSize
        );

        return new StockHistoryDto(page, page.Metadata);
    }

    [HttpGet("reorder")]
    public async Task<ActionResult<ReorderListDto>> GetReorderList() =>
        await analytics.GetReorderList();

    [HttpGet("orders")]
    public async Task<ActionResult<AdminOrdersDto>> GetOrders(
        [FromQuery] AdminOrderParams orderParams
    )
    {
        var query = context.Orders.Search(orderParams.SearchTerm);

        if (orderParams.Status is { } status)
            query = query.Where(x => x.OrderStatus == status);

        if (orderParams.Days is { } days)
            query = query.PlacedInLast(days);

        var page = await PagedList<OrderDto>.ToPagedList(
            query.OrderByDescending(x => x.OrderDate).ThenByDescending(x => x.Id).ProjectToDto(),
            orderParams.PageNumber,
            orderParams.PageSize
        );

        return new AdminOrdersDto(page, page.Metadata);
    }

    [HttpGet("orders/{id:int}")]
    public async Task<ActionResult<AdminOrderDto>> GetOrder(int id)
    {
        var query = context.Orders.Where(x => x.Id == id);
        var order = await query.ProjectToDto().FirstOrDefaultAsync();

        if (order == null)
            return NotFound();

        var extra = await query.Select(x => new { x.PaymentIntentId, x.StockReturned }).FirstAsync();

        return new AdminOrderDto(order, extra.PaymentIntentId, extra.StockReturned);
    }

    [HttpPut("orders/{id:int}/shipping")]
    public async Task<ActionResult> Ship(int id, ShippingDto shipping) =>
        ToResult(await orders.Ship(id, shipping.Carrier, shipping.TrackingNumber));

    [HttpPut("orders/{id:int}/delivered")]
    public async Task<ActionResult> MarkDelivered(int id) =>
        ToResult(await orders.MarkDelivered(id));

    [HttpDelete("orders/{id:int}/status/{shown}")]
    public async Task<ActionResult> UndoStatus(int id, OrderStatus shown) =>
        ToResult(await orders.UndoStatus(id, shown));

    [HttpPost("orders/{id:int}/refund")]
    public async Task<ActionResult> Refund(int id, RefundDto refund)
    {
        var order = await context
            .Orders.Where(x => x.Id == id)
            .Select(x => new { x.PaymentIntentId, x.OrderStatus })
            .FirstOrDefaultAsync();

        if (order == null)
            return NotFound();

        if (order.OrderStatus is OrderStatus.Pending or OrderStatus.PaymentFailed)
            return BadRequest("This order hasn't been paid, so there is nothing to refund");

        if (order.OrderStatus == OrderStatus.Refunded)
            return BadRequest("This order is already refunded");

        try
        {
            await payments.Refund(order.PaymentIntentId);
        }
        catch (StripeException ex) when (ex.StripeError?.Type == "invalid_request_error")
        {
            logger.LogError(ex, "Stripe refused to refund order {OrderId}", id);
            return BadRequest($"Stripe refused the refund: {ex.StripeError.Message}");
        }
        catch (Exception ex)
            when (ex is StripeException or HttpRequestException or TaskCanceledException)
        {
            logger.LogError(ex, "Failed to refund order {OrderId}", id);
            return BadRequest("The refund didn't go through. Trying again is safe.");
        }

        return ToResult(await orders.MarkRefunded(id, refund.ReturnStock, User.GetUsername()));
    }

    [HttpPost("orders/{id:int}/return-stock")]
    public async Task<ActionResult> ReturnStock(int id) =>
        ToResult(await orders.ReturnStock(id, User.GetUsername()));

    private ActionResult ToResult(string? error) => error == null ? NoContent() : BadRequest(error);
}
