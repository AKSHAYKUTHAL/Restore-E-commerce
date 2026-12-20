import type { IAdminProduct } from "../app/models/admin";
import { toDateCell } from "./dates";
import {
  createNameFinder,
  reviewNewProduct,
  reviewProduct,
  type Review,
  type WantedValues,
} from "./productChanges";
import { toDollars } from "./util";

const EXPORTED_STOCK = "Stock when exported";
const LOW_LEVEL = "Low-stock level";

const columns: { title: string; get: (product: IAdminProduct) => string }[] = [
  { title: "ID", get: (x) => String(x.id) },
  { title: "Name", get: (x) => x.name },
  { title: "Brand", get: (x) => x.brand },
  { title: "Type", get: (x) => x.type },
  { title: "Price", get: (x) => toDollars(x.price) },
  { title: "Sale price", get: (x) => toDollars(x.salePrice) },
  { title: "Sale starts", get: (x) => toDateCell(x.saleStart) },
  { title: "Sale ends", get: (x) => toDateCell(x.saleEnd) },
  { title: "Cost price", get: (x) => toDollars(x.costPrice) },
  { title: "Stock", get: (x) => String(x.quantityInStock) },
  { title: EXPORTED_STOCK, get: (x) => String(x.quantityInStock) },
  { title: LOW_LEVEL, get: (x) => x.lowStockLevel?.toString() ?? "" },
  { title: "Colour", get: (x) => x.colour ?? "" },
  { title: "Colour group", get: (x) => x.colourGroup ?? "" },
  { title: "Status", get: (x) => x.status },
  { title: "Publish on", get: (x) => toDateCell(x.publishAt) },
  {
    title: "Photos",
    get: (x) => [x.pictureUrl, ...x.morePhotos].join(" | "),
  },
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
 * Compares a file with the products as they are now. Rows without an ID are found by their
 * name, so importing the same new product twice doesn't add it twice. Other rows without an
 * ID are new products.
 * @returns A problem with the whole file, or what happens to each row.
 */
export function reviewSheet(
  rows: string[][],
  products: IAdminProduct[],
): { problem: string } | { reviews: Review[] } {
  const titles = rows[0].map((x) => x.trim().toLowerCase());
  const has = (title: string) => titles.includes(title.toLowerCase());

  if (!has("ID") && !has("Name"))
    return {
      problem:
        "This file has no ID or Name column. Export your products to see which columns it can have.",
    };
  const hasIds = rows
    .slice(1)
    .some((cells) => has("ID") && cells[titles.indexOf("id")]?.trim());
  if (hasIds && has("Stock") && !has(EXPORTED_STOCK))
    return {
      problem: `The column "${EXPORTED_STOCK}" is missing. It is needed to keep items that were sold in the meantime out of your stock.`,
    };

  const toKey = (name: string) => name.trim().toLowerCase();
  const productById = new Map(products.map((x) => [x.id, x]));
  const findName = createNameFinder(products);
  const rowOf = new Map<number | string, number>();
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
    const name = get("Name") ?? "";

    if (idText === "" && name === "")
      return refuse("It needs an ID, or the name of a product.");

    const sameName = products.filter(
      (x) => !x.isDeleted && toKey(x.name) === toKey(name),
    );
    if (idText === "" && sameName.length > 1)
      return refuse(
        `You have ${sameName.length} products with this name. Add the ID of the right one.`,
      );

    const product =
      idText === "" ? sameName[0] : productById.get(Number(idText));
    if (idText !== "" && !product)
      return refuse(`There is no product with ID ${idText}.`);

    const key = product?.id ?? toKey(name);
    const earlierRow = rowOf.get(key);
    if (earlierRow) return refuse(`This product is also in row ${earlierRow}.`);
    rowOf.set(key, row);

    const price = get("Price");
    const salePrice = get("Sale price");
    const costPrice = get("Cost price");
    const typedStock = get("Stock");
    // Files without IDs can be used again later, when the stock is another one. An empty
    // cell then leaves it alone
    const stock =
      idText === "" && product && typedStock === "" ? undefined : typedStock;
    const exportedStock = get(EXPORTED_STOCK) ?? "";

    if (
      idText !== "" &&
      stock !== undefined &&
      !/^\d+$/.test(exportedStock)
    )
      return refuse(`"${EXPORTED_STOCK}" must stay as it was in the export.`);

    const wanted: WantedValues = {
      name: get("Name"),
      brand: get("Brand"),
      type: get("Type"),
      description: get("Description"),
      price: price === undefined ? undefined : cleanAmount(price),
      salePrice: salePrice === undefined ? undefined : cleanAmount(salePrice),
      saleStart: get("Sale starts"),
      saleEnd: get("Sale ends"),
      costPrice: costPrice === undefined ? undefined : cleanAmount(costPrice),
      stock:
        stock === undefined
          ? undefined
          : {
              wanted: stock,
              loaded:
                idText === ""
                  ? (product?.quantityInStock ?? 0)
                  : Number(exportedStock),
            },
      lowStockLevel: get(LOW_LEVEL),
      colour: get("Colour"),
      colourGroup: get("Colour group"),
      status: get("Status"),
      publishAt: get("Publish on"),
      photos: get("Photos"),
    };

    if (!product) {
      reviews.push({
        ...reviewNewProduct(wanted, findName),
        key: `row ${row}`,
        title: `Row ${row}: ${name}, a new product`,
      });
      return;
    }

    const review = reviewProduct(product, wanted, findName);

    if (product.isDeleted && (review.change || review.errors.length > 0))
      return refuse("This product is deleted. Restore it first to change it.");

    reviews.push({ ...review, title: `Row ${row}: ${product.name}` });
  });

  return reviews.length > 0
    ? { reviews }
    : { problem: "This file has no products in it." };
}
