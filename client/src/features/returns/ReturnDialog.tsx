import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { IOrder } from "../../app/models/order";
import { returnReasons, type ReturnReason } from "../../app/models/returns";
import ProductPhoto from "../../app/shared/components/ProductPhoto";
import { getErrorMessage } from "../../lib/getErrorMessage";
import { currencyFormat } from "../../lib/util";
import { useCreateReturnMutation } from "./returnsApi";

type Props = {
  order: IOrder;
  returnable: Record<number, number>;
  open: boolean;
  onClose: () => void;
};

/** Choose what to send back, and why. The shop approves it before anything is sent. */
export default function ReturnDialog({
  order,
  returnable,
  open,
  onClose,
}: Props) {
  const items = order.orderItems.filter((x) => (returnable[x.id] ?? 0) > 0);
  // How many of each item to send back. Not in the list means not chosen
  const [chosen, setChosen] = useState<Record<number, number>>(() =>
    items.length === 1 ? { [items[0].id]: returnable[items[0].id] } : {},
  );
  const [reason, setReason] = useState<ReturnReason | "">("");
  const [note, setNote] = useState("");
  const [createReturn, { isLoading, error, reset }] = useCreateReturnMutation();

  const chosenItems = Object.entries(chosen).map(([id, quantity]) => ({
    orderItemId: Number(id),
    quantity,
  }));
  const value = chosenItems.reduce(
    (sum, x) =>
      sum +
      (order.orderItems.find((i) => i.id === x.orderItemId)?.price ?? 0) *
        x.quantity,
    0,
  );
  const needsNote = reason === "Other";
  const canSend =
    chosenItems.length > 0 && reason !== "" && (!needsNote || note.trim());

  const toggle = (id: number) =>
    setChosen(({ [id]: current, ...rest }) =>
      current ? rest : { ...rest, [id]: 1 },
    );

  const send = async () => {
    if (!canSend) return;
    try {
      await createReturn({
        orderId: order.id,
        request: { items: chosenItems, reason, note: note.trim() },
      }).unwrap();
      onClose();
    } catch {
      // Shown in the dialog
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      TransitionProps={{ onExited: reset }}
    >
      <DialogTitle>Send items back</DialogTitle>
      <DialogContent>
        <Typography
          color="text.secondary"
          sx={{ mb: 2 }}
        >
          Choose what you'd like to return. We'll check your request and email
          you how to send it. Don't post anything before that.
        </Typography>

        <Box
          component="ul"
          sx={{ listStyle: "none", p: 0, m: 0, display: "grid", gap: 1 }}
        >
          {items.map((item) => {
            const isChosen = Boolean(chosen[item.id]);
            const max = returnable[item.id];
            return (
              <Box
                component="li"
                key={item.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  p: 1,
                  pr: 1.5,
                  border: 1,
                  borderColor: isChosen ? "primary.main" : "divider",
                  borderRadius: 2,
                }}
              >
                <Checkbox
                  checked={isChosen}
                  onChange={() => toggle(item.id)}
                  slotProps={{
                    input: { "aria-label": `Return ${item.name}` },
                  }}
                />
                <ProductPhoto
                  src={item.pictureUrl}
                  size={48}
                />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }}>{item.name}</Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {currencyFormat(item.price)} each
                  </Typography>
                </Box>
                {isChosen && max > 1 && (
                  <TextField
                    select
                    size="small"
                    label="How many"
                    value={chosen[item.id]}
                    onChange={(e) =>
                      setChosen((x) => ({
                        ...x,
                        [item.id]: Number(e.target.value),
                      }))
                    }
                    sx={{ width: 110 }}
                  >
                    {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                      <MenuItem
                        key={n}
                        value={n}
                      >
                        {n}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </Box>
            );
          })}
        </Box>

        <TextField
          select
          label="Why are you sending it back?"
          value={reason}
          onChange={(e) => setReason(e.target.value as ReturnReason)}
          fullWidth
          sx={{ mt: 3 }}
        >
          {returnReasons.map((x) => (
            <MenuItem
              key={x.value}
              value={x.value}
            >
              {x.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={needsNote ? "Tell us more" : "Tell us more (optional)"}
          placeholder="For example what's damaged, or which size would fit"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          fullWidth
          multiline
          minRows={2}
          sx={{ mt: 2 }}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />

        {value > 0 && (
          <Typography sx={{ mt: 2 }}>
            Items worth <strong>{currencyFormat(value)}</strong>
            {order.discount > 0 && ", less their share of your discount"}.
            Delivery is not refunded.
          </Typography>
        )}

        {error && (
          <Alert
            severity="error"
            sx={{ mt: 2 }}
          >
            {getErrorMessage(
              error,
              "Your request wasn't sent. Please try again",
            )}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          color="inherit"
          onClick={onClose}
        >
          Cancel
        </Button>
        <LoadingButton
          variant="contained"
          loading={isLoading}
          disabled={!canSend}
          onClick={send}
        >
          Ask to return
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
