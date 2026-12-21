using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Data.Migrations;

/// <inheritdoc />
public partial class _20261221084820_AddEmailGroups : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Customer",
            table: "EmailMessages",
            type: "nvarchar(256)",
            maxLength: 256,
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "OrderId",
            table: "EmailMessages",
            type: "int",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_EmailMessages_Customer",
            table: "EmailMessages",
            column: "Customer");

        migrationBuilder.CreateIndex(
            name: "IX_EmailMessages_OrderId",
            table: "EmailMessages",
            column: "OrderId");

        // Older emails: emails to customers are about the customer they went to, and the
        // order number is in the subject of order emails, after the #
        migrationBuilder.Sql(
            """
            UPDATE EmailMessages SET Customer = [To] WHERE Kind <> 'NewOrder';

            UPDATE EmailMessages
            SET OrderId = TRY_CAST(LEFT(rest, PATINDEX('%[^0-9]%', rest + 'x') - 1) AS int)
            FROM (SELECT Id AS EmailId, SUBSTRING(Subject, CHARINDEX('#', Subject) + 1, 20) AS rest
                  FROM EmailMessages WHERE CHARINDEX('#', Subject) > 0) AS numbers
            WHERE Id = numbers.EmailId
              AND Kind IN ('OrderConfirmed', 'OrderShipped', 'OrderDelivered', 'OrderRefunded', 'NewOrder');

            UPDATE EmailMessages SET OrderId = NULL
            WHERE OrderId IS NOT NULL AND OrderId NOT IN (SELECT Id FROM Orders);

            UPDATE e SET Customer = o.BuyerEmail
            FROM EmailMessages e JOIN Orders o ON o.Id = e.OrderId
            WHERE e.Kind = 'NewOrder';
            """
        );
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_EmailMessages_Customer",
            table: "EmailMessages");

        migrationBuilder.DropIndex(
            name: "IX_EmailMessages_OrderId",
            table: "EmailMessages");

        migrationBuilder.DropColumn(
            name: "Customer",
            table: "EmailMessages");

        migrationBuilder.DropColumn(
            name: "OrderId",
            table: "EmailMessages");
    }
}
