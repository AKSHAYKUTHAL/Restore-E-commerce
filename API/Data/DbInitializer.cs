using System;
using API.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace API.Data;

public class DbInitializer
{
    public static async Task InitDb(WebApplication app)
    {
        using var scope = app.Services.CreateScope();

        var context = scope.ServiceProvider.GetRequiredService<StoreContext>()
            ?? throw new InvalidOperationException("Failed to retrieve store context");

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>()
            ?? throw new InvalidOperationException("Failed to retrieve user manager");

        await SeedData(context, userManager);
    }

    private static async Task SeedData(StoreContext context, UserManager<User> userManager)
    {
        context.Database.Migrate();

        if (!userManager.Users.Any())
        {
            var user = new User { UserName = "bob@test.com", Email = "bob@test.com" };

            await userManager.CreateAsync(user, "Pa$$w0rd");
            await userManager.AddToRoleAsync(user, "Member");

            var admin = new User { UserName = "admin@test.com", Email = "admin@test.com" };

            await userManager.CreateAsync(admin, "Pa$$w0rd");
            await userManager.AddToRolesAsync(admin, ["Member", "Admin"]);
        }

        if (context.Products.Any())
            return;

        var products = new List<Product>
        {
            new()
            {
                Name = "Angular Speedster Board 2000",
                Description =
                    "A bold all-mountain board with a black base and bright teal and coral graphics. Bindings come fitted, so you can go straight from the box to the lift.",
                Price = 20000,
                PictureUrl = "/images/products/sb-ang1.png",
                Brand = "Angular",
                Type = "Boards",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Green Angular Board 3000",
                Description =
                    "Deep green fading into white, with clean diagonal lines from nose to tail. A calm-looking board for riders who like to keep things smooth.",
                Price = 15000,
                PictureUrl = "/images/products/sb-ang2.png",
                Brand = "Angular",
                Type = "Boards",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Core Board Speed Rush 3",
                Description =
                    "Dark wood tones with a burst of copper light across the middle. Made to stand out on the slope, with bindings already in place.",
                Price = 18000,
                PictureUrl = "/images/products/sb-core1.png",
                Brand = "NetCore",
                Type = "Boards",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Net Core Super Board",
                Description =
                    "Our top board. Sharp purple and silver geometry on the top, a matching white design underneath, and bindings ready to ride.",
                Price = 30000,
                PictureUrl = "/images/products/sb-core2.png",
                Brand = "NetCore",
                Type = "Boards",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "React Board Super Whizzy Fast",
                Description =
                    "Forest green artwork with pine trees at the nose and flowing contour lines below. One for long, fast runs between the trees.",
                Price = 25000,
                PictureUrl = "/images/products/sb-react1.png",
                Brand = "React",
                Type = "Boards",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Typescript Entry Board",
                Description =
                    "A friendly first board in icy blue, with a detailed pattern on both sides. Easy to like and priced for getting started.",
                Price = 12000,
                PictureUrl = "/images/products/sb-ts1.png",
                Brand = "TypeScript",
                Type = "Boards",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Core Blue Hat",
                Description =
                    "A structured blue cap with a curved peak and a ribbed band. Good for bright days on the mountain and the walk home after.",
                Price = 1000,
                PictureUrl = "/images/products/hat-core1.png",
                Brand = "NetCore",
                Type = "Hats",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Green React Woolen Hat",
                Description =
                    "A soft green beanie with a thick ribbed cuff that folds down over your ears. Warm, simple and easy to pack.",
                Price = 8000,
                PictureUrl = "/images/products/hat-react1.png",
                Brand = "React",
                Type = "Hats",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Purple React Woolen Hat",
                Description =
                    "A purple cap with stitched chevron panels and a neat curved peak. Comfortable on the slopes and just as good in town.",
                Price = 1500,
                PictureUrl = "/images/products/hat-react2.png",
                Brand = "React",
                Type = "Hats",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Blue Code Gloves",
                Description =
                    "Teal gloves with ribbed knuckles and a buckled wrist strap. They close snugly to help keep the snow out.",
                Price = 1800,
                PictureUrl = "/images/products/glove-code1.png",
                Brand = "VS Code",
                Type = "Gloves",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Green Code Gloves",
                Description =
                    "Green gloves with a long cuff and an adjustable wrist strap. The padded fingers still leave you room to grip.",
                Price = 1500,
                PictureUrl = "/images/products/glove-code2.png",
                Brand = "VS Code",
                Type = "Gloves",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Purple React Gloves",
                Description =
                    "Muted purple gloves with textured panels and protective knuckle pads. A buckle at the wrist keeps them in place.",
                Price = 1600,
                PictureUrl = "/images/products/glove-react1.png",
                Brand = "React",
                Type = "Gloves",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Green React Gloves",
                Description =
                    "Bright green gloves with chunky padding across the hand and a wide buckled cuff. Easy to spot in a snowstorm.",
                Price = 1400,
                PictureUrl = "/images/products/glove-react2.png",
                Brand = "React",
                Type = "Gloves",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Redis Red Boots",
                Description =
                    "Bold red boots with three buckles and a padded black lining. The deep tread helps with grip on the way to the lift.",
                Price = 25000,
                PictureUrl = "/images/products/boot-redis1.png",
                Brand = "Redis",
                Type = "Boots",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Core Red Boots",
                Description =
                    "Red and black boots with quick-adjust dials and a tall, supportive shape. Built to look fast before you even start moving.",
                Price = 18999,
                PictureUrl = "/images/products/boot-core2.png",
                Brand = "NetCore",
                Type = "Boots",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Core Purple Boots",
                Description =
                    "Purple boots with sturdy buckles and a pale sole. A padded lining keeps them comfortable from first lift to last run.",
                Price = 19999,
                PictureUrl = "/images/products/boot-core1.png",
                Brand = "NetCore",
                Type = "Boots",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Angular Purple Boots",
                Description =
                    "Vivid purple boots with a dial at the ankle, speed laces and a chunky matching sole. Hard to miss, easy to fasten.",
                Price = 15000,
                PictureUrl = "/images/products/boot-ang2.png",
                Brand = "Angular",
                Type = "Boots",
                QuantityInStock = 100,
            },
            new()
            {
                Name = "Angular Blue Boots",
                Description =
                    "Blue boots with metal buckles, speed laces and a pull loop at the back. Quick to get on, even with cold hands.",
                Price = 18000,
                PictureUrl = "/images/products/boot-ang1.png",
                Brand = "Angular",
                Type = "Boots",
                QuantityInStock = 100,
            },
        };

        context.Products.AddRange(products);
        context.SaveChanges();
    }
}
