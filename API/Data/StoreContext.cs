using System;
using API.Entities;
using API.Entities.OrderAggregate;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace API.Data;

public class StoreContext(DbContextOptions options) : IdentityDbContext<User>(options)
{
    public required DbSet<Product> Products { get; set; }
    public required DbSet<Cart> Carts { get; set; }
    public required DbSet<Order> Orders { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // SQL Server doesn't store the time zone. Without it, browsers read the time as
        // local and can show the wrong day
        builder
            .Entity<Order>()
            .Property(x => x.OrderDate)
            .HasConversion(x => x, x => DateTime.SpecifyKind(x, DateTimeKind.Utc));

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
