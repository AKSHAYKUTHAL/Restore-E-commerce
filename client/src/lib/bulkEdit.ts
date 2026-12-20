import type { IAdminProduct } from "../app/models/admin";
import type { WantedValues } from "./productChanges";
import { toDollars } from "./util";

export type AmountAction =
  | "keep"
  | "set"
  | "upPercent"
  | "downPercent"
  | "up"
  | "down";
type AmountEdit = { action: AmountAction; amount: string };

export type BulkEdit = {
  price: AmountEdit;
  costPrice: AmountEdit;
  stock: AmountEdit;
  brand: string;
  type: string;
};

export const noEdit: BulkEdit = {
  price: { action: "keep", amount: "" },
  costPrice: { action: "keep", amount: "" },
  stock: { action: "keep", amount: "" },
  brand: "",
  type: "",
};

/** What is wrong with a typed amount. Nothing typed yet isn't wrong. */
export function checkAmount(
  { action, amount }: AmountEdit,
  wholeNumber = false,
) {
  const text = amount.trim();
  if (action === "keep" || text === "") return undefined;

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
  edit.action !== "keep" &&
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

/** The values this edit gives one product. */
export function applyEdit(product: IAdminProduct, edit: BulkEdit): WantedValues {
  return {
    brand: edit.brand.trim() || undefined,
    type: edit.type.trim() || undefined,
    price: changeMoney(product.price, edit.price),
    costPrice: changeMoney(product.costPrice, edit.costPrice),
    stock: changeStock(product.quantityInStock, edit.stock),
  };
}
