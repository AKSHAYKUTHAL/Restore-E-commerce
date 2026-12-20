using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261220132004_AddStockControl : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "LowStockLevel",
            table: "Products",
            type: "int",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "StockChanges",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ProductId = table.Column<int>(type: "int", nullable: false),
                Date = table.Column<DateTime>(type: "datetime2", nullable: false),
                Change = table.Column<int>(type: "int", nullable: false),
                StockAfter = table.Column<int>(type: "int", nullable: false),
                Reason = table.Column<int>(type: "int", nullable: false),
                OrderId = table.Column<int>(type: "int", nullable: true),
                ChangedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_StockChanges", x => x.Id);
                table.ForeignKey(
                    name: "FK_StockChanges_Orders_OrderId",
                    column: x => x.OrderId,
                    principalTable: "Orders",
                    principalColumn: "Id");
                table.ForeignKey(
                    name: "FK_StockChanges_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_StockChanges_OrderId",
            table: "StockChanges",
            column: "OrderId");

        migrationBuilder.CreateIndex(
            name: "IX_StockChanges_ProductId",
            table: "StockChanges",
            column: "ProductId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "StockChanges");

        migrationBuilder.DropColumn(
            name: "LowStockLevel",
            table: "Products");
    }
}
