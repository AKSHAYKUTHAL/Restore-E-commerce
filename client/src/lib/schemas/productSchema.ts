import { z } from "zod";
import { isPast, readMoment } from "../dates";
import { MAX_PHOTOS } from "../merchandising";

const toCents = (dollars: number) => Math.round(dollars * 100);

// Fields hold text while typing. An empty one is missing, which isn't the same as 0
const typedNumber = z
  .string()
  .trim()
  .transform((text) => (text === "" ? undefined : Number(text)));

const dollars = (name: string, min: number) =>
  z
    .number({ error: `${name} must be an amount, such as 19.99` })
    .min(min, `${name} must be at least $${min}`)
    .max(100_000, `${name} can't be above $100,000`)
    // Allows for tiny rounding errors in numbers such as 19.99
    .refine(
      (value) => Math.abs(value * 100 - toCents(value)) < 1e-6,
      `${name} can have at most 2 decimals`,
    )
    .transform(toCents);

const newOrExisting = (name: string) =>
  z
    .string()
    .trim()
    .min(1, `${name} is required`)
    .max(50, `${name} can be at most 50 characters`)
    .regex(/^[^,]*$/, `${name} can't contain a comma`);

const moment = (name: string) =>
  z.string().transform((text, context) => {
    const date = readMoment(text);
    if (date !== undefined) return date;
    context.addIssue(`${name} must be a date`);
    return z.NEVER;
  });

/** A saved photo, or a new one with the file to upload. */
export type PhotoInput = { url: string; file?: File };

/** The product form. People type dollars, and the result is in cents. */
export const productSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters"),
    price: typedNumber.pipe(dollars("Price", 1)),
    salePrice: typedNumber.pipe(dollars("Sale price", 1).optional()),
    saleStart: moment("The start"),
    saleEnd: moment("The end"),
    costPrice: typedNumber.pipe(dollars("Cost price", 0).optional()),
    type: newOrExisting("Type"),
    brand: newOrExisting("Brand"),
    quantityInStock: typedNumber.pipe(
      z
        .number({ error: "Quantity is required" })
        .int("Quantity must be a whole number")
        .min(0, "Quantity can't be below 0")
        .max(200, "Quantity can't be above 200"),
    ),
    // Without one, the usual level counts
    lowStockLevel: typedNumber.pipe(
      z
        .number({ error: "Low-stock level must be a number" })
        .int("Low-stock level must be a whole number")
        .min(0, "Low-stock level can't be below 0")
        .max(199, "Low-stock level can't be above 199")
        .optional(),
    ),
    colour: z.string().trim().max(30, "Colour can be at most 30 characters"),
    colourGroup: z
      .string()
      .trim()
      .max(100, "Colour group can be at most 100 characters"),
    status: z.enum(["Live", "Draft", "Scheduled"]),
    publishAt: moment("The date"),
    // The first one is the main photo
    photos: z
      .array(z.custom<PhotoInput>())
      .min(1, "Please add a photo")
      .max(MAX_PHOTOS, `A product can have at most ${MAX_PHOTOS} photos`),
  })
  .superRefine((data, context) => {
    const refuse = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });

    if (data.status === "Scheduled" && !data.publishAt)
      refuse("publishAt", "Choose when it goes into the shop");

    if (data.salePrice === undefined) return;

    if (data.salePrice >= data.price)
      refuse("salePrice", "Sale price must be below the price");
    if (data.saleEnd && isPast(data.saleEnd))
      refuse("saleEnd", "The end is already over");
    else if (data.saleStart && data.saleEnd && data.saleEnd <= data.saleStart)
      refuse("saleEnd", "The end must be after the start");
  });

// The same rules for fields that are edited on their own
export const {
  price: priceField,
  salePrice: salePriceField,
  costPrice: costPriceField,
  quantityInStock: quantityField,
  lowStockLevel: lowStockLevelField,
  colour: colourField,
  colourGroup: colourGroupField,
} = productSchema.shape;

export type ProductInput = z.input<typeof productSchema>;
export type ProductOutput = z.output<typeof productSchema>;
