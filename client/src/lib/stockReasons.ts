import type {
  AdminStockReason,
  ProductChange,
  StockChange,
} from "../app/models/admin";

/** What an admin can choose, besides not giving a reason. */
export const adminReasons: { value: AdminStockReason; label: string }[] = [
  { value: "Delivery", label: "Delivery" },
  { value: "Damaged", label: "Damaged" },
  { value: "Lost", label: "Lost" },
  { value: "Counted", label: "Counted again" },
];

/** What happened. For orders, this comes after "Order #41". */
export function describeStockChange({ reason, change }: StockChange) {
  switch (reason) {
    case "Order":
      // Customers can change an order until they pay
      return change > 0 ? "changed to fewer items" : "";
    case "OrderNotPaid":
      return "wasn't paid";
    case "OrderRefunded":
      return "refunded, items put back";
    case "Returned":
      return "returned items put back";
    case "NewProduct":
      return "New product";
    case "Import":
      return "File import";
    case "Changed":
      return "Changed by hand";
    default:
      return adminReasons.find((x) => x.value === reason)?.label ?? reason;
  }
}

/** Adds why the stock changes, to the products whose stock changes. */
export const withReason = (
  changes: ProductChange[],
  stockReason: AdminStockReason,
) =>
  changes.map((change) =>
    change.quantityInStock === undefined ? change : { ...change, stockReason },
  );
