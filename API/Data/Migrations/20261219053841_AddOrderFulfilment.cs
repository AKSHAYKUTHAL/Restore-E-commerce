using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261219053841_AddOrderFulfilment : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Carrier",
            table: "Orders",
            type: "nvarchar(60)",
            maxLength: 60,
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "DeliveredAt",
            table: "Orders",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "RefundedAt",
            table: "Orders",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "ShippedAt",
            table: "Orders",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<bool>(
            name: "StockReturned",
            table: "Orders",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.AddColumn<string>(
            name: "TrackingNumber",
            table: "Orders",
            type: "nvarchar(100)",
            maxLength: 100,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Carrier",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "DeliveredAt",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "RefundedAt",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "ShippedAt",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "StockReturned",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "TrackingNumber",
            table: "Orders");
    }
}
