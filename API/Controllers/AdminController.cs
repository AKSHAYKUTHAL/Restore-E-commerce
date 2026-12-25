using System.ComponentModel.DataAnnotations;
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
    BulkProductsService bulkProducts,
    Microsoft.Extensions.Options.IOptions<EmailSettings> emailSettings,
    EmailSignal emailSaved,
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

        var now = DateTime.UtcNow;

        var counts = new ProductCountsDto(
            await matching.InView(ProductView.All, now).CountAsync(),
            await matching.InView(ProductView.Sale, now).CountAsync(),
            await matching.InView(ProductView.Draft, now).CountAsync(),
            await matching.InView(ProductView.Low, now).CountAsync(),
            await matching.InView(ProductView.Out, now).CountAsync(),
            await matching.InView(ProductView.NoCost, now).CountAsync(),
            await matching.InView(ProductView.Deleted, now).CountAsync()
        );

        var page = await PagedList<AdminProductDto>.ToPagedList(
            matching
                .InView(productParams.View, now)
                .Sort(productParams.OrderBy)
                .ProjectToAdminDto(now),
            productParams.PageNumber,
            productParams.PageSize
        );

        return new AdminProductsDto(page, page.Metadata, counts);
    }

    // Every page at once, for spreadsheets and for changing many products together
    [HttpGet("products/all")]
    public async Task<ActionResult<List<AdminProductDto>>> GetAllProducts(
        [FromQuery] AdminProductParams productParams
    )
    {
        var now = DateTime.UtcNow;

        return await context
            .Products.AsNoTracking()
            .Search(productParams.SearchTerm)
            .Filter(productParams.Brands, productParams.Types)
            .InView(productParams.View, now)
            .Sort(productParams.OrderBy)
            .ProjectToAdminDto(now)
            .ToListAsync();
    }

    // Also the brands and types that only drafts have
    [HttpGet("products/filters")]
    public async Task<ActionResult<ProductFiltersDto>> GetProductFilters() =>
        await context.Products.NotDeleted().GetFilters(DateTime.UtcNow);

    /// <summary>A product as shoppers will see it, also when it is still a draft.</summary>
    [HttpGet("products/{id:int}/preview")]
    public async Task<ActionResult<ProductDto>> GetPreview(int id)
    {
        var now = DateTime.UtcNow;
        var product = await context
            .Products.NotDeleted()
            .Where(x => x.Id == id)
            .ProjectToDto(now)
            .FirstOrDefaultAsync();

        if (product == null)
            return NotFound();

        await context.AddColours([product], now);

        return product;
    }

    /// <summary>The products that are chosen for the home page, in order.</summary>
    [HttpGet("home-products")]
    public async Task<ActionResult<List<AdminProductDto>>> GetHomeProducts() =>
        await context
            .Products.AsNoTracking()
            .NotDeleted()
            .Where(x => x.HomePosition != null)
            .OrderBy(x => x.HomePosition)
            .ProjectToAdminDto(DateTime.UtcNow)
            .ToListAsync();

    [HttpPut("home-products")]
    public async Task<ActionResult> SetHomeProducts([MaxLength(12)] List<int> ids) =>
        ToResult(await bulkProducts.SetHomeProducts(ids));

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

    /// <summary>
    /// Emails, newest first, and whether they were sent. With a key, only the emails of
    /// that group, such as one order.
    /// </summary>
    [HttpGet("emails")]
    public async Task<ActionResult<EmailListDto>> GetEmails([FromQuery] EmailParams emailParams)
    {
        var offset = LimitOffset(emailParams);
        var page = await PagedList<EmailSummaryDto>.ToPagedList(
            context
                .EmailMessages.InGroup(emailParams.By, emailParams.Key, offset)
                .Search(emailParams.SearchTerm)
                .InState(emailParams.State)
                .OrderByDescending(x => x.Id)
                .ProjectToSummary(),
            emailParams.PageNumber,
            emailParams.PageSize
        );

        return new EmailListDto(page, page.Metadata, emailSettings.Value.CanSend);
    }

    /// <summary>Emails that belong together: by order, customer, kind or day.</summary>
    [HttpGet("emails/groups")]
    public async Task<ActionResult<EmailGroupListDto>> GetEmailGroups([FromQuery] EmailParams emailParams)
    {
        emailParams.Offset = LimitOffset(emailParams);
        var page = await context
            .EmailMessages.Search(emailParams.SearchTerm)
            .InState(emailParams.State)
            .ToGroupPage(emailParams);

        return new EmailGroupListDto(page, page.Metadata, emailSettings.Value.CanSend);
    }

    // Time zones are at most 14 hours from UTC
    private static int LimitOffset(EmailParams emailParams) => Math.Clamp(emailParams.Offset, -14 * 60, 14 * 60);

    /// <summary>
    /// Tries an email that wasn't sent again from the start. An email that was sent is
    /// sent once more, as a copy.
    /// </summary>
    [HttpPost("emails/{id:int}/send-again")]
    public async Task<ActionResult> SendEmailAgain(int id)
    {
        if (!emailSettings.Value.CanSend)
            return BadRequest("No email service is set up, so emails can't be sent.");

        var email = await context.EmailMessages.FindAsync(id);
        if (email == null)
            return NotFound();

        if (email.SentAt == null)
        {
            email.Attempts = 0;
            email.NextAttemptAt = DateTime.UtcNow;
            email.LastError = null;
        }
        else
        {
            context.EmailMessages.Add(
                new Entities.EmailMessage
                {
                    Kind = email.Kind,
                    To = email.To,
                    OrderId = email.OrderId,
                    Customer = email.Customer,
                    Subject = email.Subject,
                    Html = email.Html,
                    Text = email.Text,
                }
            );
        }

        await context.SaveChangesAsync();
        emailSaved.Wake();
        logger.LogInformation("Email {Id} will be sent again", id);
        return NoContent();
    }

    [HttpGet("emails/{id:int}")]
    public async Task<ActionResult<string>> GetEmail(int id)
    {
        var html = await context
            .EmailMessages.Where(x => x.Id == id)
            .Select(x => x.Html)
            .FirstOrDefaultAsync();

        return html == null ? NotFound() : Content(html, "text/html");
    }

    [HttpGet("orders")]
    public async Task<ActionResult<AdminOrdersDto>> GetOrders(
        [FromQuery] AdminOrderParams orderParams
    )
    {
        var query = context.Orders.Search(orderParams.SearchTerm);

        if (orderParams.Days is { } days)
            query = query.PlacedInLast(days);

        var counts = await query.CountPerTab();

        if (orderParams.Status is { } status)
            query = query.Where(x => x.OrderStatus == status);
        else if (orderParams.Problems)
            query = query.Where(x => OrderExtensions.Problems.Contains(x.OrderStatus));

        var page = await PagedList<OrderDto>.ToPagedList(
            query.OrderByDescending(x => x.OrderDate).ThenByDescending(x => x.Id).ProjectToDto(),
            orderParams.PageNumber,
            orderParams.PageSize
        );

        return new AdminOrdersDto(page, page.Metadata, counts);
    }

    [HttpGet("orders/{id:int}")]
    public async Task<ActionResult<AdminOrderDto>> GetOrder(int id)
    {
        var query = context.Orders.Where(x => x.Id == id);
        var order = await query.ProjectToDto().FirstOrDefaultAsync();

        if (order == null)
            return NotFound();

        var extra = await query
            .Select(x => new
            {
                x.PaymentIntentId,
                x.StockReturned,
                x.ReturnedAmount,
                Returns = x.Returns.Count,
            })
            .FirstAsync();

        return new AdminOrderDto(
            order,
            extra.PaymentIntentId,
            extra.StockReturned,
            extra.ReturnedAmount,
            extra.Returns
        );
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
            .Select(x => new
            {
                x.PaymentIntentId,
                x.OrderStatus,
                Left = x.Subtotal + x.DeliveryFee - x.Discount - x.ReturnedAmount,
            })
            .FirstOrDefaultAsync();

        if (order == null)
            return NotFound();

        if (order.OrderStatus is OrderStatus.Pending or OrderStatus.PaymentFailed)
            return BadRequest("This order hasn't been paid, so there is nothing to refund");

        if (order.OrderStatus == OrderStatus.Refunded)
            return BadRequest("This order is already refunded");

        if (order.Left <= 0)
            return BadRequest("Everything in this order was refunded through returns already");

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
