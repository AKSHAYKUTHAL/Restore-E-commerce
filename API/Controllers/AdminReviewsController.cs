using API.Data;
using API.DTOs;
using API.Entities;
using API.RequestHelpers;
using API.Services.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

/// <summary>Every review of the shop, to reply to, hide or remove.</summary>
[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/admin/reviews")]
public class AdminReviewsController(StoreContext context, Notifier notifications) : ControllerBase
{
    /// <summary>Newest first.</summary>
    [HttpGet]
    public async Task<ActionResult<AdminReviewListDto>> GetReviews(
        [FromQuery] AdminReviewParams reviewParams
    )
    {
        var query = context.Reviews.AsQueryable();

        if (!string.IsNullOrWhiteSpace(reviewParams.SearchTerm))
        {
            var term = reviewParams.SearchTerm.Trim();
            query = query.Where(x =>
                x.Product.Name.Contains(term)
                || x.Name.Contains(term)
                || x.User.Email!.Contains(term)
                || (x.Title != null && x.Title.Contains(term))
                || (x.Text != null && x.Text.Contains(term))
            );
        }

        if (reviewParams.Stars is { } stars)
            query = query.Where(x => x.Rating == stars);

        query = reviewParams.State switch
        {
            ReviewState.NoReply => query.Where(x => x.Reply == null && !x.IsHidden),
            ReviewState.Hidden => query.Where(x => x.IsHidden),
            _ => query,
        };

        var page = await PagedList<AdminReviewDto>.ToPagedList(
            query
                .OrderByDescending(x => x.Id)
                .Select(x => new AdminReviewDto(
                    x.Id,
                    x.ProductId,
                    x.Product.Name,
                    x.Product.PictureUrl,
                    x.Rating,
                    x.Title,
                    x.Text,
                    x.Name,
                    x.User.Email,
                    x.CreatedAt,
                    x.UpdatedAt,
                    x.IsHidden,
                    x.Reply,
                    x.RepliedAt
                )),
            reviewParams.PageNumber,
            reviewParams.PageSize
        );

        var counts = await context
            .Reviews.GroupBy(_ => 1)
            .Select(x => new AdminReviewCountsDto(
                x.Count(),
                x.Count(r => r.Reply == null && !r.IsHidden),
                x.Count(r => r.IsHidden)
            ))
            .FirstOrDefaultAsync();

        return new AdminReviewListDto(page, page.Metadata, counts ?? new(0, 0, 0));
    }

    [HttpPut("{id:int}/hidden")]
    public async Task<ActionResult> SetHidden(int id, ReviewHiddenDto hiddenDto)
    {
        var changed = await context
            .Reviews.Where(x => x.Id == id)
            .ExecuteUpdateAsync(x => x.SetProperty(r => r.IsHidden, hiddenDto.IsHidden));

        return changed == 0 ? NotFound() : NoContent();
    }

    /// <summary>Shown under the review. The customer is told about a new or changed one.</summary>
    [HttpPut("{id:int}/reply")]
    public async Task<ActionResult> Reply(int id, ReviewReplyDto replyDto)
    {
        var review = await context
            .Reviews.Include(x => x.Product)
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (review == null)
            return NotFound();

        var reply = string.IsNullOrWhiteSpace(replyDto.Reply) ? null : replyDto.Reply.Trim();
        if (reply == review.Reply)
            return NoContent();

        review.Reply = reply;
        review.RepliedAt = reply == null ? null : DateTime.UtcNow;
        if (reply != null)
            notifications.ReviewReply(review);
        await context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult> DeleteReview(int id)
    {
        await context.Reviews.Where(x => x.Id == id).ExecuteDeleteAsync();
        return NoContent();
    }
}
