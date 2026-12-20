import type { IAdminProduct } from "../app/models/admin";
import { createNameFinder, reviewProduct, type Review } from "./productChanges";
import { toDollars } from "./util";

const EXPORTED_STOCK = "Stock when exported";
const LOW_LEVEL = "Low-stock level";

const columns: { title: string; get: (product: IAdminProduct) => string }[] = [
  { title: "ID", get: (x) => String(x.id) },
  { title: "Name", get: (x) => x.name },
  { title: "Brand", get: (x) => x.brand },
  { title: "Type", get: (x) => x.type },
  { title: "Price", get: (x) => toDollars(x.price) },
  { title: "Cost price", get: (x) => toDollars(x.costPrice) },
  { title: "Stock", get: (x) => String(x.quantityInStock) },
  { title: EXPORTED_STOCK, get: (x) => String(x.quantityInStock) },
  { title: LOW_LEVEL, get: (x) => x.lowStockLevel?.toString() ?? "" },
  { title: "Description", get: (x) => x.description },
];

export const toSheet = (products: IAdminProduct[]) => [
  columns.map((x) => x.title),
  ...products.map((product) => columns.map((x) => x.get(product))),
];

/** Spreadsheets can turn 1200.50 into "$1,200.50" or "1200,50". */
function cleanAmount(text: string) {
  const amount = text.replace(/[$\s]/g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(amount))
    return amount.replaceAll(",", "");
  return /^\d*,\d{1,2}$/.test(amount) ? amount.replace(",", ".") : amount;
}

/**
 * Compares an edited file with the products as they are now.
 * @returns A problem with the whole file, or what happens to each row.
 */
export function reviewSheet(
  rows: string[][],
  products: IAdminProduct[],
): { problem: string } | { reviews: Review[] } {
  const titles = rows[0].map((x) => x.trim().toLowerCase());
  const has = (title: string) => titles.includes(title.toLowerCase());

  if (!has("ID"))
    return {
      problem:
        "This file has no ID column. Export your products first, and change that file.",
    };
  if (has("Stock") && !has(EXPORTED_STOCK))
    return {
      problem: `The column "${EXPORTED_STOCK}" is missing. It is needed to keep items that were sold in the meantime out of your stock.`,
    };

  const productById = new Map(products.map((x) => [x.id, x]));
  const findName = createNameFinder(products);
  const rowById = new Map<number, number>();
  const reviews: Review[] = [];

  rows.slice(1).forEach((cells, index) => {
    // Empty rows, which spreadsheets like to add at the end
    if (cells.every((x) => x.trim() === "")) return;

    // As numbered in the spreadsheet, where the titles are row 1
    const row = index + 2;
    const get = (title: string) =>
      has(title)
        ? (cells[titles.indexOf(title.toLowerCase())] ?? "").trim()
        : undefined;
    const refuse = (error: string) =>
      reviews.push({
        key: `row ${row}`,
        title: `Row ${row}${get("Name") ? `: ${get("Name")}` : ""}`,
        lines: [],
        errors: [error],
      });

    const idText = get("ID") ?? "";
    const id = Number(idText);
    const product = productById.get(id);
    const earlierRow = rowById.get(id);

    if (idText === "")
      return refuse("It has no ID. New products can't be added with a file.");
    if (!product) return refuse(`There is no product with ID ${idText}.`);
    if (earlierRow) return refuse(`This product is also in row ${earlierRow}.`);
    rowById.set(id, row);

    const price = get("Price");
    const costPrice = get("Cost price");
    const stock = get("Stock");
    const exportedStock = get(EXPORTED_STOCK) ?? "";

    if (stock !== undefined && !/^\d+$/.test(exportedStock))
      return refuse(`"${EXPORTED_STOCK}" must stay as it was in the export.`);

    const review = reviewProduct(
      product,
      {
        name: get("Name"),
        brand: get("Brand"),
        type: get("Type"),
        description: get("Description"),
        price: price === undefined ? undefined : cleanAmount(price),
        costPrice: costPrice === undefined ? undefined : cleanAmount(costPrice),
        stock:
          stock === undefined
            ? undefined
            : { wanted: stock, loaded: Number(exportedStock) },
        lowStockLevel: get(LOW_LEVEL),
      },
      findName,
    );

    if (product.isDeleted && (review.change || review.errors.length > 0))
      return refuse("This product is deleted. Restore it first to change it.");

    reviews.push({ ...review, title: `Row ${row}: ${product.name}` });
  });

  return reviews.length > 0
    ? { reviews }
    : { problem: "This file has no products in it." };
}
