import { zodResolver } from "@hookform/resolvers/zod";
import { Close } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Box,
  Button,
  Grid2,
  IconButton,
  InputAdornment,
  MenuItem,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useBlocker } from "react-router-dom";
import { toast } from "react-toastify";
import type {
  AdminStockReason,
  IAdminProduct,
} from "../../../app/models/admin";
import AppComboInput from "../../../app/shared/components/AppComboInput";
import AppTextInput from "../../../app/shared/components/AppTextInput";
import ConfirmDialog from "../../../app/shared/components/ConfirmDialog";
import {
  productSchema,
  type ProductInput,
  type ProductOutput,
} from "../../../lib/schemas/productSchema";
import { colours } from "../../../lib/colours";
import { toDateField } from "../../../lib/dates";
import { describeSave, LOW_STOCK } from "../../../lib/stock";
import { handleApiError, toDollars } from "../../../lib/util";
import {
  useCreateProductMutation,
  useFetchProductFiltersQuery,
  useUpdateProductMutation,
} from "../adminApi";
import FormSections, { type FormSection } from "./FormSections";
import PhotosField from "./PhotosField";
import ProductPreview from "./ProductPreview";
import ProfitHint from "./ProfitHint";
import ReasonSelect from "./ReasonSelect";

type Props = {
  // Without a product, the form adds a new one
  product?: IAdminProduct;
  // Adds a new product that starts with the values of this one
  isCopy?: boolean;
  onClose: () => void;
  // Closes too, but asks first when there are unsaved changes
  onRequestClose: () => void;
  onDirtyChange: (isDirty: boolean) => void;
  // Someone asked to close the form while it has unsaved changes
  closeRequested: boolean;
  onStay: () => void;
};

const getDefaults = (
  product: IAdminProduct | undefined,
  isCopy: boolean,
): ProductInput => ({
  name: product && isCopy ? `${product.name} (copy)` : (product?.name ?? ""),
  description: product?.description ?? "",
  price: toDollars(product?.price),
  // A copy has no sale of its own yet
  salePrice: isCopy ? "" : toDollars(product?.salePrice),
  saleStart: isCopy ? "" : toDateField(product?.saleStart),
  saleEnd: isCopy ? "" : toDateField(product?.saleEnd),
  costPrice: toDollars(product?.costPrice),
  type: product?.type ?? "",
  brand: product?.brand ?? "",
  quantityInStock: isCopy ? "0" : (product?.quantityInStock.toString() ?? ""),
  lowStockLevel: product?.lowStockLevel?.toString() ?? "",
  // A copy is often the same model in another colour
  colour: isCopy ? "" : (product?.colour ?? ""),
  colourGroup: product?.colourGroup ?? "",
  status: (!isCopy && product?.status) || "Live",
  publishAt: isCopy ? "" : toDateField(product?.publishAt),
  photos: product
    ? [product.pictureUrl, ...product.morePhotos].map((url) => ({ url }))
    : [],
});

const dateField = { inputLabel: { shrink: true } } as const;

const describeNew = {
  Live: "is now in the shop",
  Draft: "is saved as a draft",
  Scheduled: "is saved, and goes into the shop by itself",
};

const inDollars = {
  input: {
    startAdornment: <InputAdornment position="start">$</InputAdornment>,
  },
  htmlInput: { inputMode: "decimal" },
} as const;

export default function ProductForm({
  product,
  isCopy = false,
  onClose,
  onRequestClose,
  onDirtyChange,
  closeRequested,
  onStay,
}: Props) {
  const [defaultValues] = useState(() => getDefaults(product, isCopy));
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting, isDirty },
  } = useForm<ProductInput, undefined, ProductOutput>({
    mode: "onTouched",
    resolver: zodResolver(productSchema),
    defaultValues,
  });
  const values = { ...defaultValues, ...useWatch({ control }) };
  const isEdit = !!product && !isCopy;
  const [stockReason, setStockReason] = useState<AdminStockReason>("Changed");
  const isStockChanged =
    isEdit && values.quantityInStock !== defaultValues.quantityInStock;
  const photo = values.photos[0]?.url ?? "";
  const normalPrice = Math.round(Number(values.price) * 100) || 0;
  const typedSale = Math.round(Number(values.salePrice) * 100);
  const salePrice = typedSale > 0 && typedSale < normalPrice ? typedSale : 0;

  const { data: filters } = useFetchProductFiltersQuery();
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();

  // The browser's Back button
  const blocker = useBlocker(isDirty);

  useEffect(() => {
    onDirtyChange(isDirty);
    if (!isDirty) return;

    // Closing or refreshing the browser tab
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, onDirtyChange]);

  const onSubmit = async (data: ProductOutput) => {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("description", data.description);
    formData.append("price", data.price.toString());
    if (data.salePrice !== undefined) {
      formData.append("salePrice", data.salePrice.toString());
      formData.append("saleStart", data.saleStart ?? "");
      formData.append("saleEnd", data.saleEnd ?? "");
    }
    formData.append("costPrice", data.costPrice?.toString() ?? "");
    formData.append("type", data.type);
    formData.append("brand", data.brand);
    formData.append("quantityInStock", data.quantityInStock.toString());
    formData.append("lowStockLevel", data.lowStockLevel?.toString() ?? "");
    formData.append("colour", data.colour);
    formData.append("colourGroup", data.colourGroup);
    formData.append("status", data.status);
    if (data.status === "Scheduled")
      formData.append("publishAt", data.publishAt ?? "");
    for (const { url, file } of data.photos) {
      // New ones are uploaded, in the same order
      formData.append("photos", file ? "new" : url);
      if (file) formData.append("files", file);
    }

    try {
      if (product && isEdit) {
        formData.append("id", product.id.toString());
        // Lets the API apply the change to the current stock, not to this older number
        formData.append("loadedQuantity", defaultValues.quantityInStock);
        formData.append("stockReason", stockReason);
        const { quantityInStock } = await updateProduct(formData).unwrap();
        toast.success(
          describeSave(data.name, data.quantityInStock, quantityInStock),
        );
      } else {
        if (product)
          formData.append("copyPhotosFrom", product.id.toString());
        await createProduct(formData).unwrap();
        toast.success(`${data.name} ${describeNew[data.status]}`);
      }
      onClose();
    } catch (error) {
      handleApiError<ProductInput>(error, setError, [
        // Before "price", which is also part of their names
        "costPrice",
        "salePrice",
        "brand",
        "description",
        "photos",
        "name",
        "price",
        "quantityInStock",
        "lowStockLevel",
        "type",
      ]);
    }
  };

  // Files can bring colours that aren't in the list
  const colourNames = [
    ...new Set([...Object.keys(colours), values.colour].filter(Boolean)),
  ];

  const sections: FormSection[] = [
    {
      id: "photos",
      title: "Photos",
      description: "The first one is the main photo.",
      fields: (
        <>
          <Grid2 size={12}>
            <PhotosField control={control} />
          </Grid2>
        </>
      ),
    },
    {
      id: "details",
      title: "Details",
      fields: (
        <>
          <Grid2 size={12}>
            <AppTextInput
              control={control}
              name="name"
              label="Name"
            />
          </Grid2>
          <Grid2 size={12}>
            <AppTextInput
              control={control}
              name="description"
              label="Description"
              multiline
              rows={4}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppComboInput
              control={control}
              name="brand"
              label="Brand"
              items={filters?.brands ?? []}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppComboInput
              control={control}
              name="type"
              label="Type"
              items={filters?.types ?? []}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="colour"
              label="Colour (optional)"
              select
            >
              <MenuItem value="">No colour</MenuItem>
              {colourNames.map((name) => (
                <MenuItem
                  key={name}
                  value={name}
                >
                  {name}
                </MenuItem>
              ))}
            </AppTextInput>
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="colourGroup"
              label="Colour group (optional)"
              helperText="Products with the same text here show as one product, with a dot for each colour."
            />
          </Grid2>
        </>
      ),
    },
    {
      id: "price",
      title: "Price and sale",
      fields: (
        <>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="price"
              label="Price"
              slotProps={inDollars}
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="costPrice"
              label="Cost price (optional)"
              slotProps={inDollars}
            />
          </Grid2>
          <Grid2 size={12}>
            <ProfitHint
              price={values.price}
              salePrice={values.salePrice}
              cost={values.costPrice}
            />
          </Grid2>
          <Grid2 size={12}>
            <AppTextInput
              control={control}
              name="salePrice"
              label="Sale price (optional)"
              slotProps={inDollars}
              helperText="Empty means no sale."
            />
          </Grid2>
          {values.salePrice.trim() && (
            <>
              <Grid2 size={{ xs: 12, sm: 6 }}>
                <AppTextInput
                  control={control}
                  name="saleStart"
                  label="Sale starts"
                  type="datetime-local"
                  slotProps={dateField}
                  helperText="Empty means at once."
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6 }}>
                <AppTextInput
                  control={control}
                  name="saleEnd"
                  label="Sale ends"
                  type="datetime-local"
                  slotProps={dateField}
                  helperText="Empty means until you end it."
                />
              </Grid2>
            </>
          )}
        </>
      ),
    },
    {
      id: "stock",
      title: "Stock",
      fields: (
        <>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="quantityInStock"
              label="Quantity in stock"
              type="number"
            />
          </Grid2>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="lowStockLevel"
              label="Low-stock level (optional)"
              type="number"
              helperText={`Reorder when this many are left. Empty means ${LOW_STOCK}.`}
            />
          </Grid2>
          {isStockChanged && (
            <Grid2 size={12}>
              <ReasonSelect
                fullWidth
                value={stockReason}
                onReasonChange={setStockReason}
              />
            </Grid2>
          )}
        </>
      ),
    },
    {
      id: "visibility",
      title: "Visibility",
      fields: (
        <>
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <AppTextInput
              control={control}
              name="status"
              label="Status"
              select
              helperText={
                values.status === "Live"
                  ? "Customers can see and buy it."
                  : "Customers can't see it yet."
              }
            >
              <MenuItem value="Live">In the shop</MenuItem>
              <MenuItem value="Draft">Draft</MenuItem>
              <MenuItem value="Scheduled">In the shop from a date</MenuItem>
            </AppTextInput>
          </Grid2>
          {values.status === "Scheduled" && (
            <Grid2 size={{ xs: 12, sm: 6 }}>
              <AppTextInput
                control={control}
                name="publishAt"
                label="Goes into the shop"
                type="datetime-local"
                slotProps={dateField}
              />
            </Grid2>
          )}
        </>
      ),
    },
  ];

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      sx={{ display: "flex", flexDirection: "column", height: "100%" }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: { xs: 2.5, sm: 4 },
          py: 1.25,
        }}
      >
        <Typography
          id="product-form-title"
          variant="h5"
          component="h2"
        >
          {isEdit ? "Edit product" : "New product"}
        </Typography>
        <IconButton
          aria-label="Close"
          onClick={onRequestClose}
        >
          <Close />
        </IconButton>
      </Box>

      <FormSections
        sections={sections}
        aside={
          <ProductPreview
            product={{
              id: product?.id ?? 0,
              name: values.name || "Product name",
              description: values.description,
              price: salePrice || normalPrice,
              originalPrice: salePrice ? normalPrice : null,
              pictureUrl: photo,
              morePhotos: [],
              type: values.type,
              brand: values.brand,
              quantityInStock: Number(values.quantityInStock) || 0,
            }}
          />
        }
      />

      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 1,
          px: { xs: 2.5, sm: 4 },
          py: 2,
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Button
          color="inherit"
          onClick={onRequestClose}
        >
          Cancel
        </Button>
        <LoadingButton
          type="submit"
          variant="contained"
          loading={isSubmitting}
          disabled={!isDirty && !isCopy}
        >
          {isEdit ? "Save changes" : "Add product"}
        </LoadingButton>
      </Box>

      <ConfirmDialog
        open={closeRequested || blocker.state === "blocked"}
        title="Discard your changes?"
        message="What you typed hasn't been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() =>
          blocker.state === "blocked" ? blocker.proceed() : onClose()
        }
        onCancel={() => {
          blocker.reset?.();
          onStay();
        }}
      />
    </Box>
  );
}
