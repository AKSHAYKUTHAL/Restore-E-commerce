import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
} from "@mui/material";
import { useState } from "react";
import type { IOrder } from "../../../app/models/order";
import { currencyFormat } from "../../../lib/util";

type Props = {
  order: IOrder;
  // Given back already for returned items
  returnedAmount?: number;
  isRefunding: boolean;
  onRefund: (returnStock: boolean) => void;
  onClose: () => void;
};

export default function RefundDialog({
  order,
  returnedAmount = 0,
  isRefunding,
  onRefund,
  onClose,
}: Props) {
  const wasSent = !!order.shippedAt;
  // Items that were sent may come back later or never
  const [returnStock, setReturnStock] = useState(!wasSent);

  // The amount that was paid can differ from the total, and only Stripe knows it
  const amount =
    order.orderStatus === "PaymentMismatch"
      ? "everything they paid"
      : returnedAmount > 0
        ? `the ${currencyFormat(order.total - returnedAmount)} that wasn't refunded for returns yet`
        : currencyFormat(order.total);

  return (
    <Dialog
      open
      // The payment can't be stopped halfway, so wait for the result
      onClose={isRefunding ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="refund-title"
      slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
    >
      <DialogTitle
        id="refund-title"
        variant="h5"
      >
        Refund order #{order.id}?
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          The customer gets {amount} back on their card. This can't be undone.
        </DialogContentText>
        <FormControlLabel
          sx={{ mt: 2 }}
          control={
            <Checkbox
              checked={returnStock}
              onChange={(e) => setReturnStock(e.target.checked)}
            />
          }
          label="Put the items back in stock"
        />
        {wasSent && (
          <DialogContentText variant="body2">
            This order was already sent. You can also put the items back later,
            once they have returned.
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          color="inherit"
          autoFocus
          disabled={isRefunding}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={isRefunding}
          onClick={() => onRefund(returnStock)}
        >
          {isRefunding ? "Refunding…" : "Refund"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
