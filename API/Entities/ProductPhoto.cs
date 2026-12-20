namespace API.Entities;

/// <summary>A photo besides the main one.</summary>
public class ProductPhoto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public required string Url { get; set; }

    // Only for photos that were uploaded here
    public string? PublicId { get; set; }
    public int Position { get; set; }
}
