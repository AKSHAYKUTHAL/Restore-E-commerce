using API.Data;
using API.DTOs;
using API.Entities;
using API.Extensions;
using API.RequestHelpers;
using API.Services;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers
{
    public class ProductsController(
        StoreContext context,
        IMapper mapper,
        ImageService imageService,
        BulkProductsService bulkProducts,
        ILogger<ProductsController> logger
    ) : BaseApiController
    {
        private const string ChangedElsewhere =
            "This product was just changed elsewhere. Please try again";

        private readonly StoreContext context = context;

        [HttpGet]
        public async Task<ActionResult<List<Product>>> GetProducts(
            [FromQuery] ProductParams productParams
        )
        {
            var query = context
                .Products.NotDeleted()
                .Sort(productParams.OrderBy)
                .Search(productParams.SearchTerm)
                .Filter(productParams.Brands, productParams.Types)
                .AsQueryable();

            var products = await PagedList<Product>.ToPagedList(
                query,
                productParams.PageNumber,
                productParams.PageSize
            );
            Response.AddPaginationHeader(products.Metadata);

            return products;
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Product>> GetProduct(int id)
        {
            var product = await context.Products.FindAsync(id);

            if (product == null || product.IsDeleted)
                return NotFound();

            return product;
        }

        [HttpGet("filters")]
        public async Task<ActionResult> GetFilters()
        {
            var products = context.Products.NotDeleted();
            var brands = await products.Select(x => x.Brand).Distinct().ToListAsync();
            var types = await products.Select(x => x.Type).Distinct().ToListAsync();

            return Ok(new { brands, types });
        }

        [HttpGet("categories")]
        public async Task<ActionResult<List<CategoryDto>>> GetCategories() =>
            await context
                .Products.NotDeleted()
                .GroupBy(x => x.Type)
                .OrderBy(x => x.Key)
                .Select(x => new CategoryDto(x.Key, x.OrderBy(p => p.Id).First().PictureUrl))
                .ToListAsync();

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<Product>> CreateProduct(CreateProductDto productDto)
        {
            var product = mapper.Map<Product>(productDto);
            await ReuseExistingNames(product);

            if (productDto.File != null)
            {
                var imageResult = await imageService.AddImageAsync(productDto.File);

                if (imageResult.Error != null)
                {
                    return BadRequest(imageResult.Error.Message);
                }

                product.PictureUrl = imageResult.SecureUrl.AbsoluteUri;
                product.PublicId = imageResult.PublicId;
            }
            else
            {
                var source = await context.Products.FindAsync(productDto.CopyPhotoFrom ?? 0);

                if (source == null)
                    return BadRequest("Please add a photo");

                product.PictureUrl = source.PictureUrl;
                product.PublicId = source.PublicId;
            }

            context.Products.Add(product);
            context.RecordStockChange(product, StockReason.NewProduct, User.GetUsername());

            var result = await context.SaveChangesAsync() > 0;

            if (result)
                return CreatedAtAction(nameof(GetProduct), new { Id = product.Id }, product);

            return BadRequest("Problem creating new procuct");
        }

        [Authorize(Roles = "Admin")]
        [HttpPut]
        public async Task<ActionResult> UpdateProduct(UpdateProductDto updateProductDto)
        {
            var product = await context.Products.FindAsync(updateProductDto.Id);

            if (product == null)
                return NotFound();

            if (product.IsDeleted)
                return BadRequest($"{product.Name} was deleted while you were editing it");

            var currentStock = product.QuantityInStock;

            mapper.Map(updateProductDto, product);
            await ReuseExistingNames(product);

            // Apply the admin's change to the current stock, so items that sold while the
            // form was open aren't put back
            if (updateProductDto.LoadedQuantity is { } loaded)
                product.QuantityInStock = ProductExtensions.ApplyStockChange(
                    currentStock,
                    updateProductDto.QuantityInStock,
                    loaded
                );

            var oldImageId = product.PublicId;
            var oldPictureUrl = product.PictureUrl;

            if (updateProductDto.File != null)
            {
                var imageResult = await imageService.AddImageAsync(updateProductDto.File);

                if (imageResult.Error != null)
                    return BadRequest(imageResult.Error.Message);

                product.PictureUrl = imageResult.SecureUrl.AbsoluteUri;
                product.PublicId = imageResult.PublicId;
            }

            context.RecordStockChange(
                product,
                updateProductDto.StockReason ?? StockReason.Changed,
                User.GetUsername()
            );

            try
            {
                await context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                // The product still uses its old image, so discard the new upload
                if (product.PublicId != oldImageId)
                    await DeleteImage(product.PublicId);

                return BadRequest(ChangedElsewhere);
            }

            // Only delete the old image once nothing points to it: not a duplicate of this
            // product, and not a past order
            if (
                product.PublicId != oldImageId
                && !await context.Products.AnyAsync(x => x.PictureUrl == oldPictureUrl)
                && !await context.Orders.AnyAsync(order =>
                    order.OrderItems.Any(x => x.ItemOrdered.PictureUrl == oldPictureUrl)
                )
            )
                await DeleteImage(oldImageId);

            return Ok(new { product.QuantityInStock });
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("bulk")]
        public async Task<ActionResult> UpdateProducts(List<ProductChangeDto> changes) =>
            await bulkProducts.Save(changes, User.GetUsername()) is { } error ? BadRequest(error) : NoContent();

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/stock")]
        public Task<ActionResult> UpdateStock(int id, UpdateStockDto stockDto) =>
            ChangeProduct(
                id,
                product =>
                {
                    product.QuantityInStock = ProductExtensions.ApplyStockChange(
                        product.QuantityInStock,
                        stockDto.QuantityInStock,
                        stockDto.LoadedQuantity
                    );
                    context.RecordStockChange(
                        product,
                        stockDto.StockReason ?? StockReason.Changed,
                        User.GetUsername()
                    );
                }
            );

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/price")]
        public Task<ActionResult> UpdatePrice(int id, UpdatePriceDto priceDto) =>
            ChangeProduct(id, product => product.Price = priceDto.Price);

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/cost-price")]
        public Task<ActionResult> UpdateCostPrice(int id, UpdateCostPriceDto costDto) =>
            ChangeProduct(id, product => product.CostPrice = costDto.CostPrice);

        [Authorize(Roles = "Admin")]
        [HttpPost("{id:int}/restore")]
        public async Task<ActionResult> RestoreProduct(int id)
        {
            var product = await context.Products.FindAsync(id);

            if (product == null)
                return BadRequest("This product doesn't exist anymore");

            product.IsDeleted = false;

            try
            {
                await context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                return BadRequest(ChangedElsewhere);
            }

            return Ok();
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<ActionResult> DeleteProduct(int id)
        {
            var product = await context.Products.FindAsync(id);

            if (product == null || product.IsDeleted)
                return NotFound();

            product.IsDeleted = true;

            bool result;

            try
            {
                result = await context.SaveChangesAsync() > 0;
            }
            catch (DbUpdateConcurrencyException)
            {
                return BadRequest(ChangedElsewhere);
            }

            // The image stays too, because past orders show it
            if (result)
                return Ok();

            return BadRequest("Problem deleting the product");
        }

        // For changes to one value, made straight from the product list
        private async Task<ActionResult> ChangeProduct(int id, Action<Product> change)
        {
            var product = await context.Products.FindAsync(id);

            if (product == null || product.IsDeleted)
                return BadRequest("This product was deleted");

            change(product);

            try
            {
                await context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                return BadRequest(ChangedElsewhere);
            }

            return Ok(new { product.QuantityInStock });
        }

        // "angular " becomes the existing "Angular", so the shop doesn't list a brand twice
        private async Task ReuseExistingNames(Product product)
        {
            var brand = product.Brand.Trim();
            var type = product.Type.Trim();
            var others = context.Products.NotDeleted().Where(x => x.Id != product.Id);

            product.Brand =
                await others
                    .Where(x => x.Brand.ToLower() == brand.ToLower())
                    .Select(x => x.Brand)
                    .FirstOrDefaultAsync() ?? brand;
            product.Type =
                await others
                    .Where(x => x.Type.ToLower() == type.ToLower())
                    .Select(x => x.Type)
                    .FirstOrDefaultAsync() ?? type;
        }

        // A leftover image is harmless, so a failed cleanup is logged and not reported as an error
        private async Task DeleteImage(string? publicId)
        {
            if (string.IsNullOrEmpty(publicId))
                return;

            try
            {
                var result = await imageService.DeleteImageAsync(publicId);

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
}
