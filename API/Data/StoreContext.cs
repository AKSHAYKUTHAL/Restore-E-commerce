using System;
using API.Entities;
using API.Entities.OrderAggregate;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace API.Data;

public class StoreContext(DbContextOptions options) : IdentityDbContext<User>(options)
{
    public required DbSet<Product> Products { get; set; }
    public required DbSet<ProductPhoto> ProductPhotos { get; set; }
    public required DbSet<Cart> Carts { get; set; }
    public required DbSet<Order> Orders { get; set; }
    public required DbSet<StockChange> StockChanges { get; set; }
    public required DbSet<EmailMessage> EmailMessages { get; set; }
    public required DbSet<Notification> Notifications { get; set; }
    public required DbSet<Review> Reviews { get; set; }
    public required DbSet<StockAlert> StockAlerts { get; set; }
    public required DbSet<ReturnRequest> Returns { get; set; }

    // Saved notifications that NotificationInterceptor still has to send to open pages
    public HashSet<Notification> NotificationsToSend { get; } = [];

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // SQL Server doesn't store the time zone. Without it, browsers read the time as
        // local and can show the wrong day
        var utc = new ValueConverter<DateTime, DateTime>(
            x => x,
            x => DateTime.SpecifyKind(x, DateTimeKind.Utc)
        );

        builder.Entity<Order>(order =>
        {
            order.Property(x => x.OrderDate).HasConversion(utc);
            order.Property(x => x.ShippedAt).HasConversion(utc);
            order.Property(x => x.DeliveredAt).HasConversion(utc);
            order.Property(x => x.RefundedAt).HasConversion(utc);
            // Counts each voucher's uses
            order.HasIndex(x => x.PromotionCodeId);
        });

        builder.Entity<Product>(product =>
        {
            product.Property(x => x.SaleStart).HasConversion(utc);
            product.Property(x => x.SaleEnd).HasConversion(utc);
            product.Property(x => x.PublishedAt).HasConversion(utc);
        });

        builder.Entity<StockChange>().Property(x => x.Date).HasConversion(utc);

        builder.Entity<EmailMessage>(email =>
        {
            email.Property(x => x.CreatedAt).HasConversion(utc);
            email.Property(x => x.SentAt).HasConversion(utc);
            email.Property(x => x.NextAttemptAt).HasConversion(utc);
            email.HasIndex(x => new { x.SentAt, x.NextAttemptAt });
            email.HasIndex(x => x.OrderId);
            email.HasIndex(x => x.Customer);
        });

        builder.Entity<Review>(review =>
        {
            review.Property(x => x.CreatedAt).HasConversion(utc);
            review.Property(x => x.UpdatedAt).HasConversion(utc);
            review.Property(x => x.RepliedAt).HasConversion(utc);
            // One for each customer and product
            review.HasIndex(x => new { x.ProductId, x.UserId }).IsUnique();
            review.HasIndex(x => new { x.ProductId, x.IsHidden, x.Rating });
        });

        builder.Entity<StockAlert>(alert =>
        {
            alert.Property(x => x.CreatedAt).HasConversion(utc);
            alert.Property(x => x.NotifiedAt).HasConversion(utc);
            // One for each customer and product
            alert.HasIndex(x => new { x.ProductId, x.UserId }).IsUnique();
            alert.HasIndex(x => new { x.ProductId, x.NotifiedAt });
        });

        builder.Entity<ReturnRequest>(request =>
        {
            request.ToTable("Returns");
            request.Property(x => x.CreatedAt).HasConversion(utc);
            request.Property(x => x.DecidedAt).HasConversion(utc);
            request.Property(x => x.RefundedAt).HasConversion(utc);
            request.HasIndex(x => new { x.Status, x.CreatedAt });
            request.HasMany(x => x.Items).WithOne().HasForeignKey(x => x.ReturnRequestId);
        });

        builder.Entity<ReturnItem>(item =>
        {
            item.ToTable("ReturnItems");
            // An order item can't be removed while a return refers to it
            item.HasOne(x => x.OrderItem)
                .WithMany()
                .HasForeignKey(x => x.OrderItemId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Notification>(notification =>
        {
            notification.Property(x => x.CreatedAt).HasConversion(utc);
            notification.Property(x => x.ReadAt).HasConversion(utc);
            notification.HasIndex(x => new { x.UserId, x.CreatedAt });
            notification.HasIndex(x => new { x.UserId, x.Kind, x.ReadAt });
            notification.HasIndex(x => x.CreatedAt);
        });

        builder
            .Entity<IdentityRole>()
            .HasData(
                new IdentityRole
                {
                    Id = "9e9bd82c-0753-4bf1-bb2a-7e131ea81a34",
                    ConcurrencyStamp = "Member",
                    Name = "Member",
                    NormalizedName = "MEMBER",
                },
                new IdentityRole
                {
                    Id = "2c273aa2-4b54-4a54-8267-c705c4e7c7bf",
                    ConcurrencyStamp = "Admin",
                    Name = "Admin",
                    NormalizedName = "ADMIN",
                }
            );
    }
}
