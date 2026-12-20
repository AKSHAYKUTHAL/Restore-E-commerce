import { Drawer } from "@mui/material";
import { useState } from "react";
import type { IAdminProduct } from "../../../app/models/admin";
import ProductForm from "./ProductForm";

type Props = {
  open: boolean;
  product?: IAdminProduct;
  isCopy?: boolean;
  onClose: () => void;
};

/** Slides in over the list, so the list stays where it was. */
export default function ProductPanel({
  open,
  product,
  isCopy,
  onClose,
}: Props) {
  const [isDirty, setIsDirty] = useState(false);
  const [closeRequested, setCloseRequested] = useState(false);

  const close = () => {
    setCloseRequested(false);
    onClose();
  };
  const requestClose = () => (isDirty ? setCloseRequested(true) : close());

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={requestClose}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-labelledby": "product-form-title",
          sx: { width: "min(980px, 100vw)", bgcolor: "background.default" },
        },
      }}
    >
      <ProductForm
        product={product}
        isCopy={isCopy}
        onClose={close}
        onRequestClose={requestClose}
        onDirtyChange={setIsDirty}
        closeRequested={closeRequested}
        onStay={() => setCloseRequested(false)}
      />
    </Drawer>
  );
}
