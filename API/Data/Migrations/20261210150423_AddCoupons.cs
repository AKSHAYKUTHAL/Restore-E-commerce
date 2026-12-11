using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261210150423_AddCoupons : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<long>(
            name: "Coupon_AmountOff",
            table: "Carts",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Coupon_CouponId",
            table: "Carts",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Coupon_Name",
            table: "Carts",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "Coupon_PercentOff",
            table: "Carts",
            type: "decimal(5,2)",
            precision: 5,
            scale: 2,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Coupon_PromotionCode",
            table: "Carts",
            type: "nvarchar(max)",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Coupon_AmountOff",
            table: "Carts");

        migrationBuilder.DropColumn(
            name: "Coupon_CouponId",
            table: "Carts");

        migrationBuilder.DropColumn(
            name: "Coupon_Name",
            table: "Carts");

        migrationBuilder.DropColumn(
            name: "Coupon_PercentOff",
            table: "Carts");

        migrationBuilder.DropColumn(
            name: "Coupon_PromotionCode",
            table: "Carts");
    }
}
