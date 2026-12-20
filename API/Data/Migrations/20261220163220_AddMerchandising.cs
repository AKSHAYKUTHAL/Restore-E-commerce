using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261220163220_AddMerchandising : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "HomePosition",
            table: "Products",
            type: "int",
            nullable: true);

        migrationBuilder.AddColumn<bool>(
            name: "IsDraft",
            table: "Products",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.AddColumn<DateTime>(
            name: "PublishedAt",
            table: "Products",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "SaleEnd",
            table: "Products",
            type: "datetime2",
            nullable: true);

        migrationBuilder.AddColumn<long>(
            name: "SalePrice",
            table: "Products",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "SaleStart",
            table: "Products",
            type: "datetime2",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "ProductPhotos",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ProductId = table.Column<int>(type: "int", nullable: false),
                Url = table.Column<string>(type: "nvarchar(max)", nullable: false),
                PublicId = table.Column<string>(type: "nvarchar(max)", nullable: true),
                Position = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ProductPhotos", x => x.Id);
                table.ForeignKey(
                    name: "FK_ProductPhotos_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ProductPhotos_ProductId",
            table: "ProductPhotos",
            column: "ProductId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ProductPhotos");

        migrationBuilder.DropColumn(
            name: "HomePosition",
            table: "Products");

        migrationBuilder.DropColumn(
            name: "IsDraft",
            table: "Products");

        migrationBuilder.DropColumn(
            name: "PublishedAt",
            table: "Products");

        migrationBuilder.DropColumn(
            name: "SaleEnd",
            table: "Products");

        migrationBuilder.DropColumn(
            name: "SalePrice",
            table: "Products");

        migrationBuilder.DropColumn(
            name: "SaleStart",
            table: "Products");
    }
}
