import { useForm, useWatch, type FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Button, Grid2, Paper, Typography } from "@mui/material";
import { useFetchFiltersQuery } from "../catalog/catalogApi";
import { useCreateProductMutation, useUpdateProductMutation } from "./adminApi";
import { LoadingButton } from "@mui/lab";
import { handleApiError } from "../../lib/util";
import type { IProduct } from "../../app/models/product";
import AppTextInput from "../../app/shared/components/AppTextInput";
import AppSelectInput from "../../app/shared/components/AppSelectInput";
import AppDropzone from "../../app/shared/components/AppDropzone";
import {
  createProductSchema,
  type CreateProductInput,
  type CreateProductOutput,
} from "../../lib/schemas/createProductScheme";
import { useEffect } from "react";
import { toast } from "react-toastify";

type Props = {
  setEditMode: (value: boolean) => void;
  product: IProduct | null;
  refetch: () => void;
  setSelectedProduct: (value: IProduct | null) => void;
};

export type FileWithPreview = File & {
  preview: string;
};

export default function ProductForm({
  setEditMode,
  product,
  refetch,
  setSelectedProduct,
}: Props) {
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<CreateProductInput, undefined, CreateProductOutput>({
    mode: "onTouched",
    resolver: zodResolver(createProductSchema),
  });

  const watchFile = useWatch({
    control,
    name: "file",
  }) as FileWithPreview | undefined;

  const { data } = useFetchFiltersQuery();
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();

  useEffect(() => {
    if (product) reset(product);

    return () => {
      if (watchFile) URL.revokeObjectURL(watchFile.preview);
    };
  }, [product, reset, watchFile]);

  const createFormData = (items: FieldValues) => {
    const formData = new FormData();
    for (const key in items) {
      formData.append(key, items[key]);
    }

    return formData;
  };

  const onSubmit = async (data: CreateProductOutput) => {
    try {
      const formData = createFormData(data);
      if (watchFile) formData.append("file", watchFile);
      if (product) {
        // Lets the API apply the change to the current stock, not to this older number
        formData.append("loadedQuantity", product.quantityInStock.toString());
        const { quantityInStock } = await updateProduct({
          id: product.id,
          data: formData,
        }).unwrap();

        if (quantityInStock !== data.quantityInStock)
          toast.info(
            `Saved. Stock is now ${quantityInStock}, because it changed while you were editing.`,
          );
      } else await createProduct(formData).unwrap();
      setEditMode(false);
      setSelectedProduct(null);
      refetch();
    } catch (error) {
      console.log(error);
      handleApiError<CreateProductOutput>(error, setError, [
        "brand",
        "description",
        "file",
        "name",
        "pictureUrl",
        "price",
        "quantityInStock",
        "type",
      ]);
    }
  };

  const onCancel = () => {
    setEditMode(false);
    setSelectedProduct(null);
  };

  return (
    <Box
      component={Paper}
      sx={{ p: 4, maxWidth: "lg", mx: "auto" }}
    >
      <Typography
        variant="h4"
        sx={{ mb: 4 }}
      >
        Product details
      </Typography>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Grid2
          container
          spacing={3}
        >
          <Grid2 size={12}>
            <AppTextInput
              control={control}
              name="name"
              label="Product name"
            />
          </Grid2>
          <Grid2 size={6}>
            {data?.brands && (
              <AppSelectInput
                items={data.brands}
                control={control}
                name="brand"
                label="Brand"
              />
            )}
          </Grid2>
          <Grid2 size={6}>
            {data?.brands && (
              <AppSelectInput
                items={data.types}
                control={control}
                name="type"
                label="Type"
              />
            )}
          </Grid2>
          <Grid2 size={6}>
            <AppTextInput
              type="number"
              control={control}
              name="price"
              label="Price in cents"
            />
          </Grid2>
          <Grid2 size={6}>
            <AppTextInput
              type="number"
              control={control}
              name="quantityInStock"
              label="Quantity in stock"
            />
          </Grid2>
          <Grid2 size={12}>
            <AppTextInput
              control={control}
              multiline
              rows={4}
              name="description"
              label="Description"
            />
          </Grid2>
          <Grid2
            size={12}
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <AppDropzone
              name="file"
              control={control}
            />
            {watchFile?.preview ? (
              <img
                src={watchFile.preview}
                alt="preview of image"
                style={{ maxHeight: 200 }}
              />
            ) : product?.pictureUrl ? (
              <img
                src={product?.pictureUrl}
                alt="preview of image"
                style={{ maxHeight: 200 }}
              />
            ) : null}
          </Grid2>
        </Grid2>
        <Box
          display="flex"
          justifyContent="space-between"
          sx={{ mt: 3 }}
        >
          <Button
            onClick={onCancel}
            variant="contained"
            color="inherit"
          >
            Cancel
          </Button>
          <LoadingButton
            loading={isSubmitting}
            variant="contained"
            color="success"
            type="submit"
          >
            Submit
          </LoadingButton>
        </Box>
      </form>
    </Box>
  );
}
