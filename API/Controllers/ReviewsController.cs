using System.Linq.Expressions;
using System.Security.Claims;
using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using API.RequestHelpers;
using API.Services.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

/// <summary>
/// The reviews of one product. Anyone can read them. Customers who bought it can write one,
/// and change or remove it later.
/// </summary>
[ApiController]
[Route("api/products/{productId:int}/reviews")]
public class ReviewsController(StoreContext context, Notifier notifications) : ControllerBase
{
    private const string NotBought =
        "You can review products you've bought, once your payment has gone through.";

    private string? UserId => User.FindFirstValue(ClaimTypes.NameIdentifier);

    [HttpGet]
    public async Task<ActionResult<ReviewListDto>> GetReviews(
        int productId,
        [FromQuery] ReviewParams reviewParams
    )
    {
        if (!await context.Products.InShop(DateTime.UtcNow).AnyAsync(x => x.Id == productId))
            return NotFound();

        var userId = UserId;
        var shown = context.Reviews.Where(x => x.ProductId == productId && !x.IsHidden);

        var perRating = await shown
            .GroupBy(x => x.Rating)
            .Select(x => new { Rating = x.Key, Count = x.Count() })
            .ToListAsync();
        var counts = Enumerable
            .Range(1, 5)
            .Select(stars => perRating.FirstOrDefault(x => x.Rating == stars)?.Count ?? 0)
            .ToArray();
        var count = counts.Sum();
        double? average =
            count == 0 ? null : Math.Round(perRating.Sum(x => x.Rating * x.Count) / (double)count, 1);

        if (reviewParams.Stars is { } stars)
            shown = shown.Where(x => x.Rating == stars);

        var sorted = reviewParams.OrderBy switch
        {
            ReviewOrder.Highest => shown.OrderByDescending(x => x.Rating).ThenByDescending(x => x.Id),
            ReviewOrder.Lowest => shown.OrderBy(x => x.Rating).ThenByDescending(x => x.Id),
            _ => shown.OrderByDescending(x => x.Id),
        };

        var page = await PagedList<ReviewDto>.ToPagedList(
            sorted.Select(ToDto(userId)),
            reviewParams.PageNumber,
            reviewParams.PageSize
        );

        ReviewDto? mine = null;
        var canReview = false;
        if (userId != null)
        {
            mine = await context
                .Reviews.Where(x => x.ProductId == productId && x.UserId == userId)
                .Select(ToDto(userId))
                .FirstOrDefaultAsync();
            canReview = mine == null && await HasBought(productId);
        }

        return new ReviewListDto(
            page,
            page.Metadata,
            new ReviewSummaryDto(average, count, counts),
            mine,
            canReview
        );
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<ReviewDto>> CreateReview(int productId, ReviewInputDto reviewDto)
    {
        var product = await context
            .Products.InShop(DateTime.UtcNow)
            .FirstOrDefaultAsync(x => x.Id == productId);

        if (product == null)
            return NotFound();

        if (await context.Reviews.AnyAsync(x => x.ProductId == productId && x.UserId == UserId))
            return BadRequest("You've already reviewed this product. You can change your review instead.");

        if (!await HasBought(productId))
            return BadRequest(NotBought);

        var user = await context.Users.SingleAsync(x => x.Id == UserId);
        var review = new Review
        {
            ProductId = productId,
            UserId = user.Id,
            Name = ShownName(user),
        };
        Fill(review, reviewDto);
        context.Reviews.Add(review);
        notifications.NewReview(review, product.Name);

        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // The same review sent twice, such as by a double click
            return BadRequest("You've already reviewed this product. You can change your review instead.");
        }

        return ToDto(UserId).Compile()(review);
    }

    [Authorize]
    [HttpPut]
    public async Task<ActionResult<ReviewDto>> UpdateReview(int productId, ReviewInputDto reviewDto)
    {
        var review = await context.Reviews.FirstOrDefaultAsync(x =>
            x.ProductId == productId && x.UserId == UserId
        );

        if (review == null)
            return NotFound();

        Fill(review, reviewDto);
        review.UpdatedAt = DateTime.UtcNow;
        await context.SaveChangesAsync();

        return ToDto(UserId).Compile()(review);
    }

    [Authorize]
    [HttpDelete]
    public async Task<ActionResult> DeleteReview(int productId)
    {
        await context
            .Reviews.Where(x => x.ProductId == productId && x.UserId == UserId)
            .ExecuteDeleteAsync();

        return NoContent();
    }

    // Paid for, and not given back
    private Task<bool> HasBought(int productId)
    {
        var email = User.Identity?.Name;
        return context
            .Orders.Sold()
            .AnyAsync(x =>
                x.BuyerEmail == email && x.OrderItems.Any(item => item.ItemOrdered.ProductId == productId)
            );
    }

    private static void Fill(Review review, ReviewInputDto reviewDto)
    {
        review.Rating = reviewDto.Rating;
        review.Title = TrimToNull(reviewDto.Title);
        review.Text = TrimToNull(reviewDto.Text);
    }

    private static string? TrimToNull(string? text) =>
        string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    // "Kim L.": enough to be a person, without the whole name
    private static string ShownName(User user)
    {
        var parts = (user.FullName ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return parts.Length switch
        {
            0 => "A customer",
            1 => parts[0],
            _ => $"{parts[0]} {char.ToUpperInvariant(parts[^1][0])}.",
        };
    }

    private static Expression<Func<Review, ReviewDto>> ToDto(string? userId) =>
        x => new ReviewDto(
            x.Id,
            x.Rating,
            x.Title,
            x.Text,
            x.Name,
            x.CreatedAt,
            x.UpdatedAt,
            x.Reply,
            x.RepliedAt,
            x.IsHidden,
            userId != null && x.UserId == userId
        );
}
