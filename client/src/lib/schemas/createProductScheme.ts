import { z } from "zod";

const fileSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0, {
    message: "A file must be uploaded",
  })
  .transform((file) => ({
    ...file,
    preview: URL.createObjectURL(file),
  }));

export const createProductSchema = z
  .object({
    name: z.string({ error: "Name of product is required" }),
    description: z.string({ error: "Description is required" }).min(10, {
      message: "Description must be at least 10 characters",
    }),
    price: z.coerce
      .number({ error: "Price is required" })
      .min(100, "Price must be at least $1.00"),
    type: z.string({ error: "Type is required" }),
    brand: z.string({ error: "Brand is required" }),
    // An emptied field would otherwise be read as 0, which is a valid quantity
    quantityInStock: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.coerce
        .number({ error: "Quantity is required" })
        .int("Quantity must be a whole number")
        .min(0, "Quantity can't be below 0")
        .max(200, "Quantity can't be above 200"),
    ),
    pictureUrl: z.string().optional(),
    file: fileSchema.optional(),
  })
  .refine((data) => data.pictureUrl || data.file, {
    message: "Please provide an image",
    path: ["file"],
  });

export type CreateProductInput = z.input<typeof createProductSchema>;
export type CreateProductOutput = z.output<typeof createProductSchema>;
