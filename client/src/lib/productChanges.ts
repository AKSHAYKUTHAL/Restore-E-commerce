import type {
  IAdminProduct,
  ProductChange,
  ProductStatus,
  Sale,
} from "../app/models/admin";
import { isPast, isSameMoment, readMoment } from "./dates";
import {
  describeSale,
  describeStatus,
  getSale,
  MAX_PHOTOS,
} from "./merchandising";
import {
  colourField,
  colourGroupField,
  costPriceField,
  lowStockLevelField,
  priceField,
  productSchema,
  quantityField,
  salePriceField,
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
  // Empty ends the sale
  salePrice?: string;
  saleStart?: string;
  saleEnd?: string;
  costPrice?: string;
  // Loaded is the stock that the new amount was based on
  stock?: { wanted: string; loaded: number };
  // Empty means the usual level
  lowStockLevel?: string;
  // Empty removes these
  colour?: string;
  colourGroup?: string;
  status?: string;
  publishAt?: string;
  // Links, with spaces or | between them
  photos?: string;
};

export type ReviewLine = {
  label: string;
  // New products have no old values
  from?: string;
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

const colourFields = [
  { key: "colour", label: "Colour", schema: colourField },
  { key: "colourGroup", label: "Colour group", schema: colourGroupField },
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

const statuses: ProductStatus[] = ["Live", "Draft", "Scheduled"];
const dateExample = "such as 2026-12-24 09:00";

type Outcome = { line: ReviewLine; change: Partial<ProductChange> };

/** @returns What changes, a problem, or nothing. */
function reviewSale(
  product: IAdminProduct,
  wanted: WantedValues,
  price: number,
  costPrice: number | null,
): Outcome | string | undefined {
  const saved = getSale(product);
  const text = wanted.salePrice ?? toDollars(product.salePrice);

  if (text.trim() === "") {
    if (!saved)
      return wanted.saleStart?.trim() || wanted.saleEnd?.trim()
        ? "A sale needs a sale price"
        : undefined;
    return {
      line: { label: "Sale", from: describeSale(saved, price), to: "no sale" },
      change: { removeSale: true },
    };
  }

  const result = salePriceField.safeParse(text);
  if (!result.success) return result.error.issues[0].message;

  const read = (
    typed: string | undefined,
    date: string | null,
    isEnd = false,
  ) => (typed === undefined ? date : readMoment(typed, date, isEnd));
  const start = read(wanted.saleStart, product.saleStart);
  const end = read(wanted.saleEnd, product.saleEnd, true);
  if (start === undefined)
    return `The sale start must be a date, ${dateExample}`;
  if (end === undefined) return `The sale end must be a date, ${dateExample}`;

  const sale: Sale = { price: result.data ?? 0, start, end };
  if (price > 0 && sale.price >= price)
    return "Sale price must be below the price";

  const isSame =
    saved?.price === sale.price &&
    isSameMoment(saved.start, start) &&
    isSameMoment(saved.end, end);
  if (isSame) return undefined;

  if (end && isPast(end)) return "The sale end is already over";
  if (start && end && end <= start)
    return "The sale end must be after the sale start";

  return {
    line: {
      label: "Sale",
      from: describeSale(saved, product.price),
      to: describeSale(sale, price),
      note:
        costPrice !== null && sale.price < costPrice
          ? "below the cost price, so you lose money"
          : undefined,
    },
    change: { sale },
  };
}

function reviewStatus(
  product: IAdminProduct,
  wanted: WantedValues,
): Outcome | string | undefined {
  const typed = wanted.status?.trim().toLowerCase() || undefined;
  const status = typed
    ? statuses.find((x) => x.toLowerCase() === typed)
    : product.status;
  if (!status) return "Status must be Live, Draft or Scheduled";

  const publishAt =
    wanted.publishAt === undefined
      ? product.publishAt
      : readMoment(wanted.publishAt, product.publishAt);
  if (publishAt === undefined)
    return `The publish date must be a date, ${dateExample}`;

  const isSameDate = isSameMoment(publishAt, product.publishAt);
  if (status === product.status && (status !== "Scheduled" || isSameDate))
    return publishAt && !isSameDate
      ? "Set the status to Scheduled to publish it on a date"
      : undefined;

  if (status === "Scheduled") {
    if (!publishAt) return "A scheduled product needs a publish date";
    if (isPast(publishAt)) return "The publish date is already over";
  }

  return {
    line: {
      label: "Status",
      from: describeStatus(product.status, product.publishAt),
      to: describeStatus(status, publishAt),
    },
    change:
      status === "Scheduled" && publishAt ? { status, publishAt } : { status },
  };
}

const countPhotos = (count: number) =>
  count === 1 ? "1 photo" : `${count} photos`;

function reviewPhotos(
  product: IAdminProduct,
  text = "",
): Outcome | string | undefined {
  const photos = [...new Set(text.split(/[\s|]+/).filter(Boolean))];
  const saved = product.pictureUrl
    ? [product.pictureUrl, ...product.morePhotos]
    : [];
  // A product always keeps a photo, so an empty cell changes nothing
  if (photos.length === 0 || photos.join(" ") === saved.join(" "))
    return undefined;

  if (photos.length > MAX_PHOTOS)
    return `A product can have at most ${MAX_PHOTOS} photos`;
  if (!photos.every((x) => /^(https:\/\/|\/images\/)/.test(x)))
    return "Photo links must start with https://";

  return {
    line: {
      label: "Photos",
      from: countPhotos(saved.length),
      to: countPhotos(photos.length),
      note:
        photos.length === saved.length
          ? "other ones, or in another order"
          : undefined,
    },
    change: { photos },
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

  for (const { key, label, schema } of colourFields) {
    const text = wanted[key]?.trim();
    if (text === undefined || text === (product[key] ?? "")) continue;

    const result = schema.safeParse(text);
    if (!result.success) {
      errors.push(result.error.issues[0].message);
      continue;
    }
    change[key] = result.data;
    lines.push({
      label,
      from: product[key] ?? "none",
      to: result.data || "none",
    });
  }

  const outcomes = [
    reviewSale(
      product,
      wanted,
      change.price ?? product.price,
      change.removeCostPrice ? null : (change.costPrice ?? product.costPrice),
    ),
    reviewStatus(product, wanted),
    reviewPhotos(product, wanted.photos),
  ];
  for (const outcome of outcomes) {
    if (typeof outcome === "string") errors.push(outcome);
    else if (outcome) {
      lines.push(outcome.line);
      Object.assign(change, outcome.change);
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

const emptyProduct: IAdminProduct = {
  id: 0,
  name: "",
  description: "",
  price: 0,
  salePrice: null,
  saleStart: null,
  saleEnd: null,
  isOnSale: false,
  costPrice: null,
  pictureUrl: "",
  morePhotos: [],
  brand: "",
  type: "",
  quantityInStock: 0,
  lowStockLevel: null,
  colour: null,
  colourGroup: null,
  status: "Live",
  publishAt: null,
  isDeleted: false,
  waitingForStock: 0,
};

/** The same for a product that doesn't exist yet, where nothing can be left out. */
export function reviewNewProduct(
  wanted: WantedValues,
  findName: ReturnType<typeof createNameFinder>,
): Review {
  const required = [
    { label: "Name", text: wanted.name },
    { label: "Description", text: wanted.description },
    { label: "Brand", text: wanted.brand },
    { label: "Type", text: wanted.type },
    { label: "Price", text: wanted.price },
    { label: "Photos", text: wanted.photos },
  ];
  const missing = required.filter((x) => !x.text?.trim()).map((x) => x.label);

  // Without a stock, it starts with nothing in stock
  const stock = quantityField.safeParse(wanted.stock?.wanted || "0");
  const { lines, errors, change } = reviewProduct(
    emptyProduct,
    { ...wanted, stock: undefined },
    findName,
  );

  if (missing.length > 0)
    errors.unshift(`A new product also needs: ${missing.join(", ")}`);
  if (!stock.success) errors.push(stock.error.issues[0].message);

  return {
    key: "new",
    title: wanted.name ?? "",
    lines: [
      ...lines.map((line) => ({ ...line, from: undefined })),
      { label: "Stock", to: String(stock.data ?? "") },
    ],
    errors,
    change:
      errors.length === 0 && stock.success
        ? { ...change, id: undefined, quantityInStock: stock.data }
        : undefined,
  };
}

export const countProducts = (count: number) =>
  count === 1 ? "1 product" : `${count} products`;

export const describeSaved = (count: number) =>
  `${countProducts(count)} ${count === 1 ? "is" : "are"} saved`;
