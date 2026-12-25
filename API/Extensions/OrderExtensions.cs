using System;
using API.DTOs;
using API.Entities.OrderAggregate;
using Microsoft.EntityFrameworkCore;

namespace API.Extensions;

public static class OrderExtensions
{
    public static IQueryable<Order> PlacedInLast(this IQueryable<Order> query, int days)
    {
        var from = DateTime.UtcNow.AddDays(-days);
        return query.Where(x => x.OrderDate >= from);
    }

    /// <summary>Orders that count as sales: paid in full and not refunded.</summary>
    public static IQueryable<Order> Sold(this IQueryable<Order> query) =>
        query.Where(x =>
            x.OrderStatus == OrderStatus.PaymentReceived
            || x.OrderStatus == OrderStatus.Shipped
            || x.OrderStatus == OrderStatus.Delivered
        );

    public static readonly OrderStatus[] Problems =
    [
        OrderStatus.Pending,
        OrderStatus.PaymentFailed,
        OrderStatus.PaymentMismatch,
    ];

    public static async Task<OrderCountsDto> CountPerTab(this IQueryable<Order> query)
    {
        var counts = await query
            .GroupBy(x => x.OrderStatus)
            .Select(x => new { Status = x.Key, Count = x.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count);

        return new OrderCountsDto(
            counts.Values.Sum(),
            counts.GetValueOrDefault(OrderStatus.PaymentReceived),
            counts.GetValueOrDefault(OrderStatus.Shipped),
            counts.GetValueOrDefault(OrderStatus.Delivered),
            Problems.Sum(x => counts.GetValueOrDefault(x))
        );
    }

    /// <summary>Finds orders by number, such as "14" or "#14", or by the customer.</summary>
    public static IQueryable<Order> Search(this IQueryable<Order> query, string? searchTerm)
    {
        if (string.IsNullOrWhiteSpace(searchTerm))
            return query;

        var term = searchTerm.Trim().ToLower();

        if (int.TryParse(term.TrimStart('#'), out var id))
            return query.Where(x => x.Id == id);

        return query.Where(x =>
            x.BuyerEmail.ToLower().Contains(term) || x.ShippingAddress.Name.ToLower().Contains(term)
        );
    }

    public static IQueryable<OrderDto> ProjectToDto(this IQueryable<Order> query)
    {
        return query
            .Select(order => new OrderDto
            {
                Id = order.Id,
                BuyerEmail = order.BuyerEmail,
                OrderDate = order.OrderDate,
                ShippingAddress = order.ShippingAddress,
                PaymentSummary = order.PaymentSummary,
                DeliveryFee = order.DeliveryFee,
                Discount = order.Discount,
                PromotionCode = order.PromotionCode,
                Subtotal = order.Subtotal,
                OrderStatus = order.OrderStatus.ToString(),
                Total = order.GetTotal(),
                Carrier = order.Carrier,
                TrackingNumber = order.TrackingNumber,
                ShippedAt = order.ShippedAt,
                DeliveredAt = order.DeliveredAt,
                RefundedAt = order.RefundedAt,
                OrderItems = order
                    .OrderItems.Select(item => new OrderItemDto
                    {
                        Id = item.Id,
                        ProductId = item.ItemOrdered.ProductId,
                        Name = item.ItemOrdered.Name,
                        PictureUrl = item.ItemOrdered.PictureUrl,
                        Price = item.Price,
                        Quantity = item.Quantity,
                    })
                    .ToList(),
            })
            .AsNoTracking();
    }

    public static OrderDto ToDto(this Order order)
    {
        return new OrderDto
        {
            Id = order.Id,
            BuyerEmail = order.BuyerEmail,
            OrderDate = order.OrderDate,
            ShippingAddress = order.ShippingAddress,
            PaymentSummary = order.PaymentSummary,
            DeliveryFee = order.DeliveryFee,
            Discount = order.Discount,
            PromotionCode = order.PromotionCode,
            Subtotal = order.Subtotal,
            OrderStatus = order.OrderStatus.ToString(),
            Total = order.GetTotal(),
            Carrier = order.Carrier,
            TrackingNumber = order.TrackingNumber,
            ShippedAt = order.ShippedAt,
            DeliveredAt = order.DeliveredAt,
            RefundedAt = order.RefundedAt,
            OrderItems = order
                .OrderItems.Select(item => new OrderItemDto
                {
                    Id = item.Id,
                    ProductId = item.ItemOrdered.ProductId,
                    Name = item.ItemOrdered.Name,
                    PictureUrl = item.ItemOrdered.PictureUrl,
                    Price = item.Price,
                    Quantity = item.Quantity,
                })
                .ToList(),
        };
    }
}
