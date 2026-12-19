using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261218130456_AddCostPrice : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<long>(
            name: "CostPrice",
            table: "Products",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<long>(
            name: "CostPrice",
            table: "OrderItem",
            type: "bigint",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "CostPrice",
            table: "Products");

        migrationBuilder.DropColumn(
            name: "CostPrice",
            table: "OrderItem");
    }
}
