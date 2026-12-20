using System.Text.Json.Serialization;

namespace API.Entities;

[JsonConverter(typeof(JsonStringEnumConverter<ProductStatus>))]
public enum ProductStatus
{
    Live,
    Draft,

    // Goes live by itself at a chosen time
    Scheduled,
}
