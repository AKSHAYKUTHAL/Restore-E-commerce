import { Button } from "@mui/material";
import { toast } from "react-toastify";
import type { IAdminProduct } from "../../../app/models/admin";
import { useDeleteProductMutation, useRestoreProductMutation } from "../adminApi";

/** Deletes and restores products, each with a message that can undo a deletion. */
export function useProductRemoval() {
  const [deleteProduct] = useDeleteProductMutation();
  const [restoreProduct] = useRestoreProductMutation();

  const restore = async ({ id, name }: IAdminProduct) => {
    try {
      await restoreProduct(id).unwrap();
      toast.success(`${name} is back in the shop`);
    } catch {
      // The API's message is already shown
    }
  };

  const remove = async (product: IAdminProduct) => {
    try {
      await deleteProduct(product.id).unwrap();
      toast.success(
        ({ closeToast }) => (
          <>
            {product.name} is deleted
            <Button
              color="inherit"
              onClick={() => {
                closeToast();
                restore(product);
              }}
            >
              Undo
            </Button>
          </>
        ),
        { autoClose: 8000 },
      );
    } catch {
      // The API's message is already shown
    }
  };

  return { remove, restore };
}
