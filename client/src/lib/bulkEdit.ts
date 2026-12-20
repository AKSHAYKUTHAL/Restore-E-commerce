import type { IAdminProduct } from "../app/models/admin";
import type { WantedValues } from "./productChanges";
import { toDollars } from "./util";

export type AmountAction =
  | "keep"
  | "set"
  | "upPercent"
  | "downPercent"
  | "up"
  | "down"
  | "clear";
type AmountEdit = { action: AmountAction; amount: string };

export type BulkEdit = {
  price: AmountEdit;
  // Clear ends the sale
  sale: AmountEdit & { start: string; end: string };
  costPrice: AmountEdit;
  stock: AmountEdit;
  lowStockLevel: AmountEdit;
  brand: string;
  type: string;
  // Empty for no change
  status: string;
  publishAt: string;
};

export const noEdit: BulkEdit = {
  price: { action: "keep", amount: "" },
  sale: { action: "keep", amount: "", start: "", end: "" },
  costPrice: { action: "keep", amount: "" },
  stock: { action: "keep", amount: "" },
  lowStockLevel: { action: "keep", amount: "" },
  brand: "",
  type: "",
  status: "",
  publishAt: "",
};

export const needsAmount = (action: AmountAction) =>
  action !== "keep" && action !== "clear";

/** What is wrong with a typed amount. Nothing typed yet isn't wrong. */
export function checkAmount(
  { action, amount }: AmountEdit,
  wholeNumber = false,
) {
  const text = amount.trim();
  if (!needsAmount(action) || text === "") return undefined;

  if (wholeNumber)
    return /^\d+$/.test(text) ? undefined : "Must be a whole number";
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text))
    return "Must be a number, such as 19.99";
  if (action === "downPercent" && Number(text) > 100)
    return "Can't be above 100%";
  if (!action.endsWith("Percent") && !/^\d*\.?\d{0,2}$/.test(text))
    return "Can have at most 2 decimals";
  return undefined;
}

const isReady = (edit: AmountEdit, wholeNumber = false) =>
  needsAmount(edit.action) &&
  edit.amount.trim() !== "" &&
  !checkAmount(edit, wholeNumber);

function changeMoney(cents: number | null, edit: AmountEdit) {
  if (!isReady(edit)) return undefined;
  const amount = Number(edit.amount);
  if (edit.action === "set") return toDollars(Math.round(amount * 100));
  // A cost that isn't known can't go up or down
  if (cents === null) return undefined;

  const next = {
    upPercent: cents * (1 + amount / 100),
    downPercent: cents * (1 - amount / 100),
    up: cents + amount * 100,
    down: cents - amount * 100,
    keep: cents,
    clear: cents,
  }[edit.action];
  // The extra step removes tiny errors, such as 1.1 times 15 being 16.500000000000002
  return toDollars(Math.round(Number(next.toFixed(6))));
}

function changeStock(loaded: number, edit: AmountEdit) {
  if (!isReady(edit, true)) return undefined;
  const amount = Number(edit.amount);
  const base = edit.action === "set" ? 0 : loaded;
  const wanted = edit.action === "down" ? base - amount : base + amount;
  return { wanted: String(wanted), loaded };
}

function changeLevel(edit: AmountEdit) {
  if (edit.action === "clear") return "";
  return isReady(edit, true) ? edit.amount : undefined;
}

/** Percentages are taken off the normal price, or off the new one when that changes too. */
function changeSale(price: number, { start, end, ...edit }: BulkEdit["sale"]) {
  if (edit.action === "clear") return { salePrice: "" };
  const salePrice = changeMoney(price, edit);
  return salePrice === undefined
    ? {}
    : { salePrice, saleStart: start, saleEnd: end };
}

/** The values this edit gives one product. */
export function applyEdit(product: IAdminProduct, edit: BulkEdit): WantedValues {
  const price = changeMoney(product.price, edit.price);

  return {
    brand: edit.brand.trim() || undefined,
    type: edit.type.trim() || undefined,
    price,
    ...changeSale(
      price === undefined ? product.price : Math.round(Number(price) * 100),
      edit.sale,
    ),
    costPrice: changeMoney(product.costPrice, edit.costPrice),
    stock: changeStock(product.quantityInStock, edit.stock),
    lowStockLevel: changeLevel(edit.lowStockLevel),
    status: edit.status || undefined,
    publishAt: edit.status === "Scheduled" ? edit.publishAt : undefined,
  };
}
