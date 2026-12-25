using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261225162039_AddDiscountCodeUses : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "PromotionCode",
            table: "Orders",
            type: "nvarchar(50)",
            maxLength: 50,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "PromotionCodeId",
            table: "Orders",
            type: "nvarchar(255)",
            maxLength: 255,
            nullable: true);

        migrationBuilder.AddColumn<long>(
            name: "Coupon_MaxRedemptions",
            table: "Carts",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<long>(
            name: "Coupon_MinimumAmount",
            table: "Carts",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Coupon_PromotionCodeId",
            table: "Carts",
            type: "nvarchar(255)",
            maxLength: 255,
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_Orders_PromotionCodeId",
            table: "Orders",
            column: "PromotionCodeId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_Orders_PromotionCodeId",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "PromotionCode",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "PromotionCodeId",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "Coupon_MaxRedemptions",
            table: "Carts");

        migrationBuilder.DropColumn(
            name: "Coupon_MinimumAmount",
            table: "Carts");

        migrationBuilder.DropColumn(
            name: "Coupon_PromotionCodeId",
            table: "Carts");
    }
}
