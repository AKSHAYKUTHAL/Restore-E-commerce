using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <summary>
/// Replaces the Latin sample text on the seeded products. Descriptions that were
/// edited since are left alone.
/// </summary>
public partial class _20261218054210_ReplacePlaceholderDescriptions : Migration
{
    private const string Lorem =
        "Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Maecenas porttitor congue massa. Fusce posuere, magna sed pulvinar ultricies, purus lectus malesuada libero, sit amet commodo magna eros quis urna.";

    private const string Nunc =
        "Nunc viverra imperdiet enim. Fusce est. Vivamus a tellus.";

    private const string Suspendisse =
        "Suspendisse dui purus, scelerisque at, vulputate vitae, pretium mattis, nunc. Mauris eget neque at sem venenatis eleifend. Ut nonummy.";

    private const string Pellentesque =
        "Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Proin pharetra nonummy pede. Mauris et orci.";

    private const string Fusce =
        "Fusce posuere, magna sed pulvinar ultricies, purus lectus malesuada libero, sit amet commodo magna eros quis urna.";

    private const string Aenean =
        "Aenean nec lorem. In porttitor. Donec laoreet nonummy augue.";

    private static readonly (string Image, string Placeholder, string Description)[] Products =
    [
        (
            "sb-ang1",
            Lorem,
            "A bold all-mountain board with a black base and bright teal and coral graphics. Bindings come fitted, so you can go straight from the box to the lift."
        ),
        (
            "sb-ang2",
            Nunc,
            "Deep green fading into white, with clean diagonal lines from nose to tail. A calm-looking board for riders who like to keep things smooth."
        ),
        (
            "sb-core1",
            Suspendisse,
            "Dark wood tones with a burst of copper light across the middle. Made to stand out on the slope, with bindings already in place."
        ),
        (
            "sb-core2",
            Pellentesque,
            "Our top board. Sharp purple and silver geometry on the top, a matching white design underneath, and bindings ready to ride."
        ),
        (
            "sb-react1",
            Lorem,
            "Forest green artwork with pine trees at the nose and flowing contour lines below. One for long, fast runs between the trees."
        ),
        (
            "sb-ts1",
            Lorem,
            "A friendly first board in icy blue, with a detailed pattern on both sides. Easy to like and priced for getting started."
        ),
        (
            "hat-core1",
            Fusce,
            "A structured blue cap with a curved peak and a ribbed band. Good for bright days on the mountain and the walk home after."
        ),
        (
            "hat-react1",
            Fusce,
            "A soft green beanie with a thick ribbed cuff that folds down over your ears. Warm, simple and easy to pack."
        ),
        (
            "hat-react2",
            Fusce,
            "A purple cap with stitched chevron panels and a neat curved peak. Comfortable on the slopes and just as good in town."
        ),
        (
            "glove-code1",
            Fusce,
            "Teal gloves with ribbed knuckles and a buckled wrist strap. They close snugly to help keep the snow out."
        ),
        (
            "glove-code2",
            Fusce,
            "Green gloves with a long cuff and an adjustable wrist strap. The padded fingers still leave you room to grip."
        ),
        (
            "glove-react1",
            Fusce,
            "Muted purple gloves with textured panels and protective knuckle pads. A buckle at the wrist keeps them in place."
        ),
        (
            "glove-react2",
            Fusce,
            "Bright green gloves with chunky padding across the hand and a wide buckled cuff. Easy to spot in a snowstorm."
        ),
        (
            "boot-redis1",
            Suspendisse,
            "Bold red boots with three buckles and a padded black lining. The deep tread helps with grip on the way to the lift."
        ),
        (
            "boot-core2",
            Lorem,
            "Red and black boots with quick-adjust dials and a tall, supportive shape. Built to look fast before you even start moving."
        ),
        (
            "boot-core1",
            Pellentesque,
            "Purple boots with sturdy buckles and a pale sole. A padded lining keeps them comfortable from first lift to last run."
        ),
        (
            "boot-ang2",
            Aenean,
            "Vivid purple boots with a dial at the ankle, speed laces and a chunky matching sole. Hard to miss, easy to fasten."
        ),
        (
            "boot-ang1",
            Suspendisse,
            "Blue boots with metal buckles, speed laces and a pull loop at the back. Quick to get on, even with cold hands."
        ),
    ];

    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        foreach (var (image, placeholder, description) in Products)
            migrationBuilder.Sql(ReplaceDescription(image, placeholder, description));
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        foreach (var (image, placeholder, description) in Products)
            migrationBuilder.Sql(ReplaceDescription(image, description, placeholder));
    }

    // Every value is a constant from this file, so nothing here needs escaping
    private static string ReplaceDescription(string image, string from, string to) =>
        $"""
        UPDATE [Products] SET [Description] = N'{to}'
        WHERE [PictureUrl] = N'/images/products/{image}.png' AND [Description] = N'{from}';
        """;
}
