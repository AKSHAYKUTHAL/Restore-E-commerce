using System.Text.Json.Serialization;

namespace API.Entities;

// Stored as numbers, so add new ones at the end
[JsonConverter(typeof(JsonStringEnumConverter<StockReason>))]
public enum StockReason
{
    // An admin who didn't give a reason
    Changed,
    Delivery,
    Damaged,
    Lost,
    Counted,
    Import,

    // Set by the app itself
    NewProduct,
    Order,
    OrderNotPaid,
    OrderRefunded,
    Returned,
}
