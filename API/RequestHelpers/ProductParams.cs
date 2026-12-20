namespace API.RequestHelpers;

public class ProductParams : PaginationParams
{
    public string? OrderBy { get; set; }
    public string? SearchTerm { get; set; }
    public string? Brands { get; set; }
    public string? Types { get; set; }
    public bool OnSale { get; set; }

    // In cents
    public long? MinPrice { get; set; }
    public long? MaxPrice { get; set; }

    // Shows one product of each model instead of every colour
    public bool OnePerModel { get; set; }
}
