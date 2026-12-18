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
        ILogger<ProductsController> logger
    ) : BaseApiController
    {
        private readonly StoreContext context = context;

        [HttpGet]
        public async Task<ActionResult<List<Product>>> GetProducts(
            [FromQuery] ProductParams productParams
        )
        {
            var query = context
                .Products.Sort(productParams.OrderBy)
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

            if (product == null)
                return NotFound();

            return product;
        }

        [HttpGet("filters")]
        public async Task<ActionResult> GetFilters()
        {
            var brands = await context.Products.Select(x => x.Brand).Distinct().ToListAsync();
            var types = await context.Products.Select(x => x.Type).Distinct().ToListAsync();

            return Ok(new { brands, types });
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<Product>> CreateProduct(CreateProductDto productDto)
        {
            var product = mapper.Map<Product>(productDto);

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

            context.Products.Add(product);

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

            mapper.Map(updateProductDto, product);

            var oldImageId = product.PublicId;

            if (updateProductDto.File != null)
            {
                var imageResult = await imageService.AddImageAsync(updateProductDto.File);

                if (imageResult.Error != null)
                    return BadRequest(imageResult.Error.Message);

                product.PictureUrl = imageResult.SecureUrl.AbsoluteUri;
                product.PublicId = imageResult.PublicId;
            }

            bool result;

            try
            {
                result = await context.SaveChangesAsync() > 0;
            }
            catch (DbUpdateConcurrencyException)
            {
                // The product still uses its old image, so discard the new upload
                if (product.PublicId != oldImageId)
                    await DeleteImage(product.PublicId);

                return BadRequest("This product was just changed elsewhere. Please try again");
            }

            if (result)
            {
                // Only delete the old image once the product no longer points to it
                if (product.PublicId != oldImageId)
                    await DeleteImage(oldImageId);

                return NoContent();
            }

            return BadRequest("Problem updating product");
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<ActionResult> DeleteProduct(int id)
        {
            var product = await context.Products.FindAsync(id);

            if (product == null)
                return NotFound();

            context.Products.Remove(product);

            bool result;

            try
            {
                result = await context.SaveChangesAsync() > 0;
            }
            catch (DbUpdateConcurrencyException)
            {
                return BadRequest("This product was just changed elsewhere. Please try again");
            }

            if (result)
            {
                await DeleteImage(product.PublicId);

                return Ok();
            }

            return BadRequest("Problem deleting the product");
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
