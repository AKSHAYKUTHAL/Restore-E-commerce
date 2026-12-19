using System;

namespace API.Entities.OrderAggregate;

public class OrderItem
{
    public int Id { get; set; }
    public required ProductItemOrdered ItemOrdered { get; set; }
    public long Price { get; set; }

    // The cost when it was ordered, so later cost changes don't rewrite past profit
    public long? CostPrice { get; set; }
    public int Quantity { get; set; }
}
