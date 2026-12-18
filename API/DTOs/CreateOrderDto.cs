using System;
using API.Entities.OrderAggregate;

namespace API.DTOs;

public class CreateOrderDto
{
    public required ShippingAddress ShippingAddress { get; set; }
    public required PaymentSummary PaymentSummary { get; set; }

    // What the customer saw when they pressed Pay
    public long? ExpectedTotal { get; set; }
    public List<ExpectedItemDto>? ExpectedItems { get; set; }
}

public record ExpectedItemDto(int ProductId, int Quantity, long Price);
