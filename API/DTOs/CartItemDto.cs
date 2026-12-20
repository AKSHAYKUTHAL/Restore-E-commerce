namespace API.DTOs;

public class CartItemDto
{
    public int ProductId { get; set; }
    public required string Name { get; set; }
    public long Price { get; set; }

    // Only during a sale
    public long? OriginalPrice { get; set; }
    public required string PictureUrl { get; set; }
    public required string Brand { get; set; }
    public required string Type { get; set; }
    public int Quantity { get; set; }
    public int QuantityInStock { get; set; }

    // Deleted, or taken out of the shop
    public bool IsUnavailable { get; set; }
}
