import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";
import { useState, type FormEvent } from "react";
import type { IOrder } from "../../../app/models/order";

type Props = {
  order: IOrder;
  isSaving: boolean;
  onSave: (shipping: { carrier: string; trackingNumber: string }) => void;
  onClose: () => void;
};

/** Marks an order as shipped, or corrects the tracking details of a shipped one. */
export default function ShippingDialog({
  order,
  isSaving,
  onSave,
  onClose,
}: Props) {
  const [carrier, setCarrier] = useState(order.carrier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber ?? "",
  );
  const isShipped = order.orderStatus !== "PaymentReceived";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isSaving) onSave({ carrier, trackingNumber });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="shipping-title"
      slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle
          id="shipping-title"
          variant="h5"
        >
          {isShipped ? "Edit tracking" : `Ship order #${order.id}`}
        </DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2.5 }}>
          <DialogContentText>
            The customer sees this on their order page. You can leave it empty.
          </DialogContentText>
          <TextField
            label="Carrier, such as DHL"
            value={carrier}
            autoFocus
            onChange={(e) => setCarrier(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />
          <TextField
            label="Tracking number"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            color="inherit"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSaving}
          >
            {isShipped ? "Save" : "Mark as shipped"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
