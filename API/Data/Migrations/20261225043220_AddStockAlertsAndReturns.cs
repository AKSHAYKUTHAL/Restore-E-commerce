using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261225043220_AddStockAlertsAndReturns : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<long>(
            name: "ReturnedAmount",
            table: "Orders",
            type: "bigint",
            nullable: false,
            defaultValue: 0L);

        migrationBuilder.CreateTable(
            name: "Returns",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                OrderId = table.Column<int>(type: "int", nullable: false),
                Reason = table.Column<int>(type: "int", nullable: false),
                Note = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                Answer = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                DecidedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                RefundAmount = table.Column<long>(type: "bigint", nullable: true),
                RefundedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                StockReturned = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Returns", x => x.Id);
                table.ForeignKey(
                    name: "FK_Returns_Orders_OrderId",
                    column: x => x.OrderId,
                    principalTable: "Orders",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "StockAlerts",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ProductId = table.Column<int>(type: "int", nullable: false),
                UserId = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                NotifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_StockAlerts", x => x.Id);
                table.ForeignKey(
                    name: "FK_StockAlerts_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_StockAlerts_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ReturnItems",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ReturnRequestId = table.Column<int>(type: "int", nullable: false),
                OrderItemId = table.Column<int>(type: "int", nullable: false),
                Quantity = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ReturnItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_ReturnItems_OrderItem_OrderItemId",
                    column: x => x.OrderItemId,
                    principalTable: "OrderItem",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_ReturnItems_Returns_ReturnRequestId",
                    column: x => x.ReturnRequestId,
                    principalTable: "Returns",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ReturnItems_OrderItemId",
            table: "ReturnItems",
            column: "OrderItemId");

        migrationBuilder.CreateIndex(
            name: "IX_ReturnItems_ReturnRequestId",
            table: "ReturnItems",
            column: "ReturnRequestId");

        migrationBuilder.CreateIndex(
            name: "IX_Returns_OrderId",
            table: "Returns",
            column: "OrderId");

        migrationBuilder.CreateIndex(
            name: "IX_Returns_Status_CreatedAt",
            table: "Returns",
            columns: new[] { "Status", "CreatedAt" });

        migrationBuilder.CreateIndex(
            name: "IX_StockAlerts_ProductId_NotifiedAt",
            table: "StockAlerts",
            columns: new[] { "ProductId", "NotifiedAt" });

        migrationBuilder.CreateIndex(
            name: "IX_StockAlerts_ProductId_UserId",
            table: "StockAlerts",
            columns: new[] { "ProductId", "UserId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_StockAlerts_UserId",
            table: "StockAlerts",
            column: "UserId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ReturnItems");

        migrationBuilder.DropTable(
            name: "StockAlerts");

        migrationBuilder.DropTable(
            name: "Returns");

        migrationBuilder.DropColumn(
            name: "ReturnedAmount",
            table: "Orders");
    }
}
