using System.ComponentModel.DataAnnotations;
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
        ProductPhotosService photos,
        BulkProductsService bulkProducts
    ) : BaseApiController
    {
        private const string ChangedElsewhere =
            "This product was just changed elsewhere. Please try again";

        private readonly StoreContext context = context;

        [HttpGet]
        public async Task<ActionResult<List<ProductDto>>> GetProducts(
            [FromQuery] ProductParams productParams
        )
        {
            var now = DateTime.UtcNow;
            var query = context
                .Products.InShop(now)
                .Search(productParams.SearchTerm)
                .Filter(productParams.Brands, productParams.Types)
                .CostsBetween(productParams.MinPrice, productParams.MaxPrice, now);

            if (productParams.OnSale)
                query = query.OnSale(now);

            if (productParams.OnePerModel)
                query = query.OnePerModel(latest: productParams.OrderBy == "newest");

            // Last, because a list of other products can't be sorted before it is filtered
            query = query.Sort(productParams.OrderBy, now);

            var products = await PagedList<ProductDto>.ToPagedList(
                query.ProjectToDto(now),
                productParams.PageNumber,
                productParams.PageSize
            );
            await context.AddColours(products, now);
            Response.AddPaginationHeader(products.Metadata);

            return products;
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ProductDto>> GetProduct(int id)
        {
            var now = DateTime.UtcNow;
            var product = await context
                .Products.InShop(now)
                .Where(x => x.Id == id)
                .ProjectToDto(now)
                .FirstOrDefaultAsync();

            if (product == null)
                return NotFound();

            await context.AddColours([product], now);

            return product;
        }

        /// <summary>These products, in this order. Those that left the shop are left out.</summary>
        [HttpGet("list")]
        public async Task<ActionResult<List<ProductDto>>> GetList(
            [FromQuery, MaxLength(100)] List<int> ids
        )
        {
            var now = DateTime.UtcNow;
            var products = await context
                .Products.InShop(now)
                .Where(x => ids.Contains(x.Id))
                .ProjectToDto(now)
                .ToListAsync();
            await context.AddColours(products, now);

            return products.OrderBy(x => ids.IndexOf(x.Id)).ToList();
        }

        /// <summary>One product of every other type that goes well with this one.</summary>
        [HttpGet("{id:int}/look")]
        public async Task<ActionResult<List<ProductDto>>> GetLook(int id)
        {
            var now = DateTime.UtcNow;
            var inShop = context.Products.InShop(now);
            var product = await inShop
                .Where(x => x.Id == id)
                .Select(x => new { x.Type, x.Brand, x.Colour })
                .FirstOrDefaultAsync();

            if (product == null)
                return NotFound();

            var others = await inShop
                .Where(x => x.Type != product.Type && x.QuantityInStock > 0)
                .Select(x => new { x.Id, x.Type, x.Brand, x.Colour })
                .ToListAsync();

            // The same colour matters most, and then the same brand
            var ids = others
                .GroupBy(x => x.Type)
                .Select(group =>
                    group
                        .OrderByDescending(x => x.Colour != null && x.Colour == product.Colour)
                        .ThenByDescending(x => x.Brand == product.Brand)
                        .ThenBy(x => x.Id)
                        .First()
                        .Id
                )
                .Take(4)
                .ToList();

            return await GetList(ids);
        }

        [HttpGet("filters")]
        public async Task<ActionResult<ProductFiltersDto>> GetFilters()
        {
            var now = DateTime.UtcNow;

            return await context.Products.InShop(now).GetFilters(now);
        }

        [HttpGet("categories")]
        public async Task<ActionResult<List<CategoryDto>>> GetCategories() =>
            await context
                .Products.InShop(DateTime.UtcNow)
                .OnePerModel()
                .GroupBy(x => x.Type)
                .OrderBy(x => x.Key)
                .Select(x => new CategoryDto(
                    x.Key,
                    x.OrderBy(p => p.Id).First().PictureUrl,
                    x.Count()
                ))
                .ToListAsync();

        [HttpGet("home")]
        public async Task<ActionResult<HomeProductsDto>> GetHomeProducts()
        {
            var now = DateTime.UtcNow;
            var products = context.Products.InShop(now);
            var chosen = await products
                .Where(x => x.HomePosition != null)
                .OrderBy(x => x.HomePosition)
                .ProjectToDto(now)
                .ToListAsync();

            var shown =
                chosen.Count > 0
                    ? chosen
                    : await products
                        .Sort("priceDesc", now)
                        .Take(8)
                        .ProjectToDto(now)
                        .ToListAsync();
            await context.AddColours(shown, now);

            return new HomeProductsDto(chosen.Count > 0, shown);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult> CreateProduct([FromForm] CreateProductDto productDto)
        {
            var product = mapper.Map<Product>(productDto);
            // Until its status is set
            product.IsDraft = true;

            if (TidyAndCheck(product, productDto.Status, productDto.PublishAt) is { } error)
                return BadRequest(error);

            await ReuseExistingNames(product);

            var source = await FindWithPhotos(productDto.CopyPhotosFrom ?? 0);
            var (newPhotos, uploadError) = await photos.Upload(
                productDto.Photos,
                productDto.Files,
                source?.GetPhotos() ?? []
            );

            if (uploadError != null)
                return BadRequest(uploadError);

            product.SetPhotos(newPhotos);

            context.Products.Add(product);
            context.RecordStockChange(product, StockReason.NewProduct, User.GetUsername());

            await context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProduct), new { product.Id }, new { product.Id });
        }

        [Authorize(Roles = "Admin")]
        [HttpPut]
        public async Task<ActionResult> UpdateProduct(
            [FromForm] UpdateProductDto updateProductDto
        )
        {
            var product = await FindWithPhotos(updateProductDto.Id);

            if (product == null)
                return NotFound();

            if (product.IsDeleted)
                return BadRequest($"{product.Name} was deleted while you were editing it");

            var currentStock = product.QuantityInStock;

            mapper.Map(updateProductDto, product);

            if (
                TidyAndCheck(product, updateProductDto.Status, updateProductDto.PublishAt) is
                { } error
            )
                return BadRequest(error);

            await ReuseExistingNames(product);

            // Apply the admin's change to the current stock, so items that sold while the
            // form was open aren't put back
            if (updateProductDto.LoadedQuantity is { } loaded)
                product.QuantityInStock = ProductExtensions.ApplyStockChange(
                    currentStock,
                    updateProductDto.QuantityInStock,
                    loaded
                );

            var oldPhotos = product.GetPhotos();
            var (newPhotos, uploadError) = await photos.Upload(
                updateProductDto.Photos,
                updateProductDto.Files,
                oldPhotos
            );

            if (uploadError != null)
                return BadRequest(uploadError);

            product.SetPhotos(newPhotos);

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
                // The product still has its old photos, so discard the new uploads
                await photos.DeleteUnused(newPhotos.Except(oldPhotos));

                return BadRequest(ChangedElsewhere);
            }

            await photos.DeleteUnused(oldPhotos.Except(newPhotos));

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
                    return null;
                }
            );

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/price")]
        public Task<ActionResult> UpdatePrice(int id, UpdatePriceDto priceDto) =>
            ChangeProduct(
                id,
                product =>
                {
                    product.Price = priceDto.Price;
                    return product.CheckSale(DateTime.UtcNow);
                }
            );

        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/cost-price")]
        public Task<ActionResult> UpdateCostPrice(int id, UpdateCostPriceDto costDto) =>
            ChangeProduct(
                id,
                product =>
                {
                    product.CostPrice = costDto.CostPrice;
                    return null;
                }
            );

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

        // For changes to one value, made straight from the product list. The change returns
        // what is wrong with it, if anything
        private async Task<ActionResult> ChangeProduct(int id, Func<Product, string?> change)
        {
            var product = await context.Products.FindAsync(id);

            if (product == null || product.IsDeleted)
                return BadRequest("This product was deleted");

            if (change(product) is { } error)
                return BadRequest(error);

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

        private Task<Product?> FindWithPhotos(int id) =>
            context.Products.Include(x => x.MorePhotos).FirstOrDefaultAsync(x => x.Id == id);

        private static string? TidyAndCheck(
            Product product,
            ProductStatus status,
            DateTime? publishAt
        )
        {
            var now = DateTime.UtcNow;

            product.Colour = ProductRules.TrimToNull(product.Colour);
            product.ColourGroup = ProductRules.TrimToNull(product.ColourGroup);

            // Dates mean nothing without a sale price
            product.SetSale(
                product.SalePrice is { } price
                    ? new SaleDto
                    {
                        Price = price,
                        Start = product.SaleStart,
                        End = product.SaleEnd,
                    }
                    : null
            );

            return product.CheckSale(now) ?? product.SetStatus(status, publishAt, now);
        }
    }
}
