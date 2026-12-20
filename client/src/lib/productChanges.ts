import type { IAdminProduct, ProductChange } from "../app/models/admin";
import {
  costPriceField,
  lowStockLevelField,
  priceField,
  productSchema,
  quantityField,
} from "./schemas/productSchema";
import { LOW_STOCK } from "./stock";
import { currencyFormat, toDollars } from "./util";

/** New values as people type them. Whatever is left out stays as it is. */
export type WantedValues = {
  name?: string;
  description?: string;
  brand?: string;
  type?: string;
  price?: string;
  costPrice?: string;
  // Loaded is the stock that the new amount was based on
  stock?: { wanted: string; loaded: number };
  // Empty means the usual level
  lowStockLevel?: string;
};

export type ReviewLine = {
  label: string;
  from: string;
  to: string;
  note?: string;
};

/** What would happen to one product, to look at before saving. */
export type Review = {
  key: string | number;
  title: string;
  lines: ReviewLine[];
  errors: string[];
  // Only when there is something to save
  change?: ProductChange;
};

const { name, description, brand, type } = productSchema.shape;
const textFields = [
  { key: "name", label: "Name", schema: name },
  { key: "description", label: "Description", schema: description },
] as const;
const groupFields = [
  { key: "brand", label: "Brand", schema: brand },
  { key: "type", label: "Type", schema: type },
] as const;

const tidy = (text: string) => text.replaceAll("\r\n", "\n").trim();
const showCost = (cents: number | null) =>
  cents === null ? "Not set" : currencyFormat(cents);

const showLevel = (level: number | null) =>
  level === null ? `the usual ${LOW_STOCK}` : String(level);

/** "angular" becomes the existing "Angular", as the API does too. */
export function createNameFinder(products: IAdminProduct[]) {
  const collect = (key: "brand" | "type") =>
    new Map(
      products
        .filter((x) => !x.isDeleted)
        .map((x) => [x[key].toLowerCase(), x[key]]),
    );
  const known = { brand: collect("brand"), type: collect("type") };

  return (key: "brand" | "type", typed: string) => {
    const text = typed.trim();
    const existing = known[key].get(text.toLowerCase());
    if (existing === undefined) known[key].set(text.toLowerCase(), text);
    return existing ?? text;
  };
}

export function reviewProduct(
  product: IAdminProduct,
  wanted: WantedValues,
  findName: ReturnType<typeof createNameFinder>,
): Review {
  const lines: ReviewLine[] = [];
  const errors: string[] = [];
  const change: ProductChange = { id: product.id };

  for (const { key, label, schema } of textFields) {
    const text = wanted[key];
    // Unchanged values aren't checked, because older ones may not follow today's rules
    if (text === undefined || tidy(text) === tidy(product[key])) continue;

    const result = schema.safeParse(tidy(text));
    if (!result.success) {
      errors.push(result.error.issues[0].message);
      continue;
    }
    change[key] = result.data;
    lines.push({ label, from: product[key], to: result.data });
  }

  for (const { key, label, schema } of groupFields) {
    const text = wanted[key]?.trim();
    if (
      text === undefined ||
      text.toLowerCase() === product[key].trim().toLowerCase()
    )
      continue;

    const result = schema.safeParse(text);
    if (!result.success) {
      errors.push(result.error.issues[0].message);
      continue;
    }
    change[key] = findName(key, result.data);
    lines.push({ label, from: product[key], to: change[key] });
  }

  if (wanted.price !== undefined && wanted.price !== toDollars(product.price)) {
    const result = priceField.safeParse(wanted.price);
    if (!result.success) errors.push(result.error.issues[0].message);
    else if (result.data !== product.price) {
      change.price = result.data;
      lines.push({
        label: "Price",
        from: currencyFormat(product.price),
        to: currencyFormat(result.data),
      });
    }
  }

  if (
    wanted.costPrice !== undefined &&
    wanted.costPrice !== toDollars(product.costPrice)
  ) {
    const result = costPriceField.safeParse(wanted.costPrice);
    if (!result.success) errors.push(result.error.issues[0].message);
    else if ((result.data ?? null) !== product.costPrice) {
      if (result.data === undefined) change.removeCostPrice = true;
      else change.costPrice = result.data;
      lines.push({
        label: "Cost price",
        from: showCost(product.costPrice),
        to: showCost(result.data ?? null),
      });
    }
  }

  if (wanted.stock && wanted.stock.wanted !== String(wanted.stock.loaded)) {
    const { loaded } = wanted.stock;
    const current = product.quantityInStock;
    const result = quantityField.safeParse(wanted.stock.wanted);
    if (!result.success) errors.push(result.error.issues[0].message);
    // Already at the wanted amount: most likely the same file was saved before, and the
    // difference must not be added again
    else if (result.data !== loaded && result.data !== current) {
      change.quantityInStock = result.data;
      change.loadedQuantity = loaded;
      lines.push({
        label: "Stock",
        from: String(current),
        to: String(Math.max(current + result.data - loaded, 0)),
        note:
          current === loaded
            ? undefined
            : `your change of ${result.data > loaded ? "+" : ""}${result.data - loaded} is applied to the current ${current}`,
      });
    }
  }

  if (wanted.lowStockLevel !== undefined) {
    const result = lowStockLevelField.safeParse(wanted.lowStockLevel);
    if (!result.success) errors.push(result.error.issues[0].message);
    else if ((result.data ?? null) !== product.lowStockLevel) {
      if (result.data === undefined) change.removeLowStockLevel = true;
      else change.lowStockLevel = result.data;
      lines.push({
        label: "Low-stock level",
        from: showLevel(product.lowStockLevel),
        to: showLevel(result.data ?? null),
      });
    }
  }

  return {
    key: product.id,
    title: product.name,
    lines,
    errors,
    change: lines.length > 0 && errors.length === 0 ? change : undefined,
  };
}

export const countProducts = (count: number) =>
  count === 1 ? "1 product" : `${count} products`;

export const describeSaved = (count: number) =>
  `${countProducts(count)} ${count === 1 ? "is" : "are"} saved`;
