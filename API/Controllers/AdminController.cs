using System.ComponentModel.DataAnnotations;
using API.Data;
using API.DTOs;
using API.Extensions;
using API.RequestHelpers;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

/// <summary>What the admin pages show. Changes to products are in ProductsController.</summary>
[Authorize(Roles = "Admin")]
public class AdminController(StoreContext context, AnalyticsService analytics) : BaseApiController
{
    [HttpGet("analytics")]
    public async Task<ActionResult<AnalyticsDto>> GetAnalytics(
        [Range(1, 366)] int days = 30,
        string? timeZone = null
    ) => await analytics.GetAnalytics(days, timeZone);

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

        var view = productParams.View switch
        {
            ProductView.Low => available.LowStock(),
            ProductView.Out => available.OutOfStock(),
            ProductView.NoCost => available.WithoutCost(),
            ProductView.Deleted => matching.Where(x => x.IsDeleted),
            _ => available,
        };

        var page = await PagedList<AdminProductDto>.ToPagedList(
            view.Sort(productParams.OrderBy).ProjectToAdminDto(),
            productParams.PageNumber,
            productParams.PageSize
        );

        return new AdminProductsDto(page, page.Metadata, counts);
    }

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

        return new AdminOrderDto(order, await query.Select(x => x.PaymentIntentId).FirstAsync());
    }
}
