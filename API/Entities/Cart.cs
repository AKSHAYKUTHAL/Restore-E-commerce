namespace API.Entities;

public class Cart
{
    public int Id { get; set; }
    public required string CartId { get; set; }
    public List<CartItem> Items { get; set; } = [];
    public string? ClientSecret { get; set; }
    public string? PaymentIntentId { get; set; }
    public AppCoupon? Coupon { get; set; }

    public void AddItem(Product product, int quantity)
    {
        if (product == null)
            ArgumentNullException.ThrowIfNull(product);
        if (quantity <= 0)
            throw new ArgumentException("Quantity should be greater than zero", nameof(quantity));

        var exisitingItem = FindItem(product.Id);

        if (exisitingItem == null)
        {
            Items.Add(new CartItem { Product = product, Quantity = quantity });
        }
        else
        {
            exisitingItem.Quantity += quantity;
        }
    }

    public void RemoveItem(int productId, int quantity)
    {
        if (quantity <= 0)
            throw new ArgumentException("Quantity should be greater than zero", nameof(quantity));

        var exisitingItem = FindItem(productId);

        if (exisitingItem == null)
            return;

        exisitingItem.Quantity -= quantity;
        if (exisitingItem.Quantity <= 0)
            Items.Remove(exisitingItem);
    }

    private CartItem? FindItem(int productId)
    {
        return Items.FirstOrDefault(item => item.ProductId == productId);
    }
}
