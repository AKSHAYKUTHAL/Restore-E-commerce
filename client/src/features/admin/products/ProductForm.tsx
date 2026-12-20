import { zodResolver } from "@hookform/resolvers/zod";
import { Close } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Box,
  Button,
  Grid2,
  IconButton,
  InputAdornment,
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
import AppDropzone from "../../../app/shared/components/AppDropzone";
import AppTextInput from "../../../app/shared/components/AppTextInput";
import ConfirmDialog from "../../../app/shared/components/ConfirmDialog";
import {
  productSchema,
  type ProductInput,
  type ProductOutput,
} from "../../../lib/schemas/productSchema";
import { describeSave, LOW_STOCK } from "../../../lib/stock";
import { handleApiError, toDollars } from "../../../lib/util";
import { useFetchFiltersQuery } from "../../catalog/catalogApi";
import { useCreateProductMutation, useUpdateProductMutation } from "../adminApi";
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
  costPrice: toDollars(product?.costPrice),
  type: product?.type ?? "",
  brand: product?.brand ?? "",
  quantityInStock: isCopy ? "0" : (product?.quantityInStock.toString() ?? ""),
  lowStockLevel: product?.lowStockLevel?.toString() ?? "",
  pictureUrl: product?.pictureUrl ?? "",
  file: null,
});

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
  const photo = usePhotoUrl(values.file) ?? values.pictureUrl;

  const { data: filters } = useFetchFiltersQuery();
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
    formData.append("costPrice", data.costPrice?.toString() ?? "");
    formData.append("type", data.type);
    formData.append("brand", data.brand);
    formData.append("quantityInStock", data.quantityInStock.toString());
    formData.append("lowStockLevel", data.lowStockLevel?.toString() ?? "");
    if (data.file) formData.append("file", data.file);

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
        if (product && !data.file)
          formData.append("copyPhotoFrom", product.id.toString());
        await createProduct(formData).unwrap();
        toast.success(`${data.name} is now in the shop`);
      }
      onClose();
    } catch (error) {
      handleApiError<ProductInput>(error, setError, [
        // Before "price", which is also part of its name
        "costPrice",
        "brand",
        "description",
        "file",
        "name",
        "price",
        "quantityInStock",
        "lowStockLevel",
        "type",
      ]);
    }
  };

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
          py: 2,
        }}
      >
        <Typography
          id="product-form-title"
          variant="h4"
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

      <Box
        sx={{ flexGrow: 1, overflowY: "auto", px: { xs: 2.5, sm: 4 }, py: 1 }}
      >
        <Grid2
          container
          spacing={4}
        >
          <Grid2 size={{ xs: 12, md: 7.5 }}>
            <Grid2
              container
              spacing={2.5}
            >
              <Grid2 size={12}>
                <AppDropzone
                  control={control}
                  name="file"
                  preview={photo}
                />
              </Grid2>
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
                  cost={values.costPrice}
                />
              </Grid2>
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
            </Grid2>
          </Grid2>
          <Grid2 size={{ xs: 12, md: 4.5 }}>
            <ProductPreview
              product={{
                id: product?.id ?? 0,
                name: values.name || "Product name",
                description: values.description,
                price: Math.round(Number(values.price) * 100) || 0,
                pictureUrl: photo,
                type: values.type,
                brand: values.brand,
                quantityInStock: Number(values.quantityInStock) || 0,
              }}
            />
          </Grid2>
        </Grid2>
      </Box>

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

/** Something to show for a chosen photo before it is uploaded. */
function usePhotoUrl(file: File | null) {
  const [photo, setPhoto] = useState<{ file: File; url: string }>();

  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto({ file, url: reader.result as string });
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);

  return photo && photo.file === file ? photo.url : undefined;
}
