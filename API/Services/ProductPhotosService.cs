using API.Data;
using API.Extensions;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

public record Photo(string Url, string? PublicId);

public record UploadResult(List<Photo> Photos, string? Error = null);

/// <summary>Uploads product photos, and removes those that nothing shows anymore.</summary>
public class ProductPhotosService(
    StoreContext context,
    ImageService images,
    ILogger<ProductPhotosService> logger
)
{
    // Stands for the next uploaded file in a list of photo links
    private const string NewPhoto = "new";

    /// <summary>Uploads the new photos and puts them in order with the ones to keep.</summary>
    /// <param name="wanted">The main photo first: "new", or the link of a known photo.</param>
    public async Task<UploadResult> Upload(
        List<string> wanted,
        List<IFormFile> files,
        List<Photo> known
    )
    {
        if (wanted.Count == 0)
            return new([], "Please add a photo");

        if (wanted.Count > ProductRules.MaxPhotos)
            return new([], $"A product can have at most {ProductRules.MaxPhotos} photos");

        if (
            wanted.Count(x => x == NewPhoto) != files.Count
            || wanted.Any(x => x != NewPhoto && known.All(photo => photo.Url != x))
        )
            return new([], "The photos of this product were just changed. Please open it again");

        var results = await Task.WhenAll(files.Select(images.AddImageAsync));
        var uploaded = results
            .Where(x => x.Error == null)
            .Select(x => new Photo(x.SecureUrl.AbsoluteUri, x.PublicId))
            .ToList();

        if (results.FirstOrDefault(x => x.Error != null) is { } failed)
        {
            await DeleteUnused(uploaded);
            return new([], failed.Error.Message);
        }

        var next = new Queue<Photo>(uploaded);

        return new([
            .. wanted.Select(x =>
                x == NewPhoto ? next.Dequeue() : known.First(photo => photo.Url == x)
            ),
        ]);
    }

    /// <summary>
    /// Deletes photos that no product and no past order shows. Copies of a product share
    /// theirs. Call this after saving.
    /// </summary>
    public async Task DeleteUnused(IEnumerable<Photo> photos)
    {
        foreach (var (url, publicId) in photos)
        {
            if (
                string.IsNullOrEmpty(publicId)
                || await context.Products.AnyAsync(x => x.PictureUrl == url)
                || await context.ProductPhotos.AnyAsync(x => x.Url == url)
                || await context.Orders.AnyAsync(order =>
                    order.OrderItems.Any(x => x.ItemOrdered.PictureUrl == url)
                )
            )
                continue;

            await Delete(publicId);
        }
    }

    // A leftover image is harmless, so a failed cleanup is logged and not reported as an error
    private async Task Delete(string publicId)
    {
        try
        {
            var result = await images.DeleteImageAsync(publicId);

            if (result.Error != null)
                logger.LogWarning(
                    "Failed to delete image {PublicId}: {Error}",
                    publicId,
                    result.Error.Message
                );
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to delete image {PublicId}", publicId);
        }
    }
}
