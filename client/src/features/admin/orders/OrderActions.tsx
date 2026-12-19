import { Box, Button } from "@mui/material";
import { useRef, useState } from "react";
import { toast } from "react-toastify";
import type { AdminOrder } from "../../../app/models/admin";
import {
  useDeliverOrderMutation,
  useRefundOrderMutation,
  useReturnStockMutation,
  useShipOrderMutation,
  useUndoOrderStatusMutation,
} from "../adminApi";
import RefundDialog from "./RefundDialog";
import ShippingDialog from "./ShippingDialog";

type Props = {
  data: AdminOrder;
};

/** What an admin can do with an order, which depends on its status. */
export default function OrderActions({ data }: Props) {
  const { order, stockReturned } = data;
  const { id, orderStatus: status } = order;
  const [dialog, setDialog] = useState<"shipping" | "refund">();
  // A double click is faster than the buttons are disabled
  const isRunning = useRef(false);
  const [ship, shipping] = useShipOrderMutation();
  const [deliver, delivering] = useDeliverOrderMutation();
  const [undo, undoing] = useUndoOrderStatusMutation();
  const [refund, refunding] = useRefundOrderMutation();
  const [returnStock, returning] = useReturnStockMutation();

  const isShipped = status === "Shipped";
  const isDelivered = status === "Delivered";
  const canRefund =
    status === "PaymentReceived" ||
    status === "PaymentMismatch" ||
    isShipped ||
    isDelivered;
  const isBusy =
    shipping.isLoading ||
    delivering.isLoading ||
    undoing.isLoading ||
    refunding.isLoading ||
    returning.isLoading;

  const run = async (change: () => Promise<unknown>, message: string) => {
    if (isRunning.current) return;
    isRunning.current = true;

    try {
      await change();
      toast.success(message);
      setDialog(undefined);
    } catch {
      // The API's message is already shown, and an open dialog stays for another try
    }

    isRunning.current = false;
  };

  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 4 }}>
        {status === "PaymentReceived" && (
          <Button
            variant="contained"
            disabled={isBusy}
            onClick={() => setDialog("shipping")}
          >
            Mark as shipped
          </Button>
        )}
        {isShipped && (
          <Button
            variant="contained"
            disabled={isBusy}
            onClick={() =>
              run(() => deliver(id).unwrap(), `Order #${id} is delivered`)
            }
          >
            Mark as delivered
          </Button>
        )}
        {(isShipped || isDelivered) && (
          <>
            <Button
              variant="outlined"
              color="inherit"
              disabled={isBusy}
              onClick={() => setDialog("shipping")}
            >
              Edit tracking
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              disabled={isBusy}
              onClick={() =>
                run(
                  () => undo({ id, status }).unwrap(),
                  `Order #${id} is back to ${isShipped ? "paid" : "shipped"}`,
                )
              }
            >
              {isShipped ? "Not shipped yet" : "Not delivered yet"}
            </Button>
          </>
        )}
        {status === "Refunded" && !stockReturned && (
          <Button
            variant="contained"
            disabled={isBusy}
            onClick={() =>
              run(
                () => returnStock(id).unwrap(),
                "The items are back in stock",
              )
            }
          >
            Put the items back in stock
          </Button>
        )}
        {canRefund && (
          <Button
            variant="outlined"
            color="error"
            disabled={isBusy}
            onClick={() => setDialog("refund")}
          >
            Refund
          </Button>
        )}
      </Box>
      {dialog === "shipping" && (
        <ShippingDialog
          order={order}
          isSaving={shipping.isLoading}
          onSave={(details) =>
            run(
              () => ship({ id, ...details }).unwrap(),
              status === "PaymentReceived"
                ? `Order #${id} is shipped`
                : "The tracking details are saved",
            )
          }
          onClose={() => setDialog(undefined)}
        />
      )}
      {dialog === "refund" && (
        <RefundDialog
          order={order}
          isRefunding={refunding.isLoading}
          onRefund={(putBack) =>
            run(
              () => refund({ id, returnStock: putBack }).unwrap(),
              `Order #${id} is refunded`,
            )
          }
          onClose={() => setDialog(undefined)}
        />
      )}
    </>
  );
}
