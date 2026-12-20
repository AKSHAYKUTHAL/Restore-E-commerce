using API.DTOs;
using API.Entities;
using API.Services;

namespace API.Extensions;

/// <summary>
/// When a product is on sale and when shoppers see it. Both follow from dates, so sales and
/// planned products start by themselves.
/// </summary>
public static class ProductRules
{
    public const int DaysNew = 30;
    public const int MaxPhotos = 6;

    // For products from before dates were stored. Without one, they would count as new when
    // they come back into the shop
    private static readonly DateTime LongAgo = new(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public static string? TrimToNull(string? text) =>
        string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    public static bool IsOnSale(this Product product, DateTime now) =>
        product.SalePrice != null
        && (product.SaleStart == null || product.SaleStart <= now)
        && (product.SaleEnd == null || product.SaleEnd > now);

    /// <summary>What a customer pays right now.</summary>
    public static long GetPrice(this Product product, DateTime now) =>
        product.IsOnSale(now) ? product.SalePrice!.Value : product.Price;

    public static bool IsInShop(this Product product, DateTime now) =>
        !product.IsDeleted
        && !product.IsDraft
        && (product.PublishedAt == null || product.PublishedAt <= now);

    public static void SetSale(this Product product, SaleDto? sale)
    {
        product.SalePrice = sale?.Price;
        product.SaleStart = sale?.Start?.ToUniversalTime();
        product.SaleEnd = sale?.End?.ToUniversalTime();
    }

    /// <summary>All photos, the main one first. Needs MorePhotos to be loaded.</summary>
    public static List<Photo> GetPhotos(this Product product) =>
        [
            new(product.PictureUrl, product.PublicId),
            .. product
                .MorePhotos.OrderBy(x => x.Position)
                .Select(x => new Photo(x.Url, x.PublicId)),
        ];

    public static void SetPhotos(this Product product, List<Photo> photos)
    {
        if (product.GetPhotos().SequenceEqual(photos))
            return;

        (product.PictureUrl, product.PublicId) = photos[0];
        product.MorePhotos.Clear();
        product.MorePhotos.AddRange(
            photos
                .Skip(1)
                .Select(
                    (x, index) =>
                        new ProductPhoto
                        {
                            Url = x.Url,
                            PublicId = x.PublicId,
                            Position = index,
                        }
                )
        );
    }

    /// <returns>What is wrong with the sale, for after the price or the sale changed.</returns>
    public static string? CheckSale(this Product product, DateTime now)
    {
        // A sale that is over can't do any harm
        if (product.SalePrice is not { } salePrice || product.SaleEnd <= now)
            return null;

        if (salePrice >= product.Price)
            return $"The sale price of {product.Name} must be below its price";

        return product.SaleEnd <= product.SaleStart
            ? $"The sale of {product.Name} must end after it starts"
            : null;
    }

    /// <returns>What is wrong, or null when the status is set.</returns>
    public static string? SetStatus(
        this Product product,
        ProductStatus status,
        DateTime? publishAt,
        DateTime now
    )
    {
        var isPlanned = product.PublishedAt > now;

        switch (status)
        {
            case ProductStatus.Draft:
                // Was it in the shop before? Then it isn't new when it comes back
                if (isPlanned)
                    product.PublishedAt = null;
                else if (!product.IsDraft)
                    product.PublishedAt ??= LongAgo;
                product.IsDraft = true;
                return null;

            case ProductStatus.Scheduled:
                var planned = publishAt?.ToUniversalTime();

                if (planned == null)
                    return $"Choose when {product.Name} goes into the shop";

                // The planned time can pass while an admin edits something else
                if (planned <= now && (product.IsDraft || planned != product.PublishedAt))
                    return $"{product.Name} can't go into the shop in the past";

                product.PublishedAt = planned;
                product.IsDraft = false;
                return null;

            default:
                if (isPlanned || product.IsDraft)
                    product.PublishedAt = isPlanned ? now : product.PublishedAt ?? now;
                product.IsDraft = false;
                return null;
        }
    }
}
