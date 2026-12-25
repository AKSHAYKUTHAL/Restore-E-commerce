import { AssignmentReturnOutlined, Storefront } from "@mui/icons-material";
import { Box, Button, Divider, Paper, Typography } from "@mui/material";
import { Fragment, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { IOrder } from "../../app/models/order";
import { returnReasons, type ReturnRequest } from "../../app/models/returns";
import ConfirmDialog from "../../app/shared/components/ConfirmDialog";
import ProductPhoto from "../../app/shared/components/ProductPhoto";
import { showDay } from "../../lib/dates";
import { currencyFormat } from "../../lib/util";
import ReturnDialog from "./ReturnDialog";
import ReturnStatusChip from "./ReturnStatusChip";
import {
  useCancelReturnMutation,
  useFetchOrderReturnsQuery,
} from "./returnsApi";

type Props = { order: IOrder };

/** Returns of a delivered order: asking for one, and how each one is going. */
export default function OrderReturns({ order }: Props) {
  const canHaveReturns = ["Delivered", "Refunded"].includes(order.orderStatus);
  const { data } = useFetchOrderReturnsQuery(order.id, {
    skip: !canHaveReturns,
  });
  const [isAsking, setIsAsking] = useState(false);
  const [cancelling, setCancelling] = useState<ReturnRequest | null>(null);
  const [cancelReturn] = useCancelReturnMutation();
  const { hash } = useLocation();

  // A notification about a return opens the order here
  const hasData = Boolean(data);
  useEffect(() => {
    if (hasData && hash === "#returns")
      document
        .getElementById("returns")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hasData, hash]);

  if (!data || (!data.canReturn && data.returns.length === 0)) return null;

  return (
    <Paper
      id="returns"
      elevation={0}
      sx={{ p: 3, mt: 2, borderRadius: 3, scrollMarginTop: 96 }}
    >
      <Typography
        variant="h5"
        component="h2"
      >
        Returns
      </Typography>
      {data.canReturn && data.returnUntil && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 2,
            mt: 1.5,
          }}
        >
          <Button
            variant="outlined"
            startIcon={<AssignmentReturnOutlined />}
            onClick={() => setIsAsking(true)}
          >
            Return items
          </Button>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            You can ask until {showDay(data.returnUntil)}.
          </Typography>
        </Box>
      )}

      {data.returns.map((request) => (
        <Fragment key={request.id}>
          <Divider sx={{ my: 2.5 }} />
          <ReturnSummary
            request={request}
            onCancel={() => setCancelling(request)}
          />
        </Fragment>
      ))}

      {isAsking && (
        <ReturnDialog
          order={order}
          returnable={data.returnable}
          open
          onClose={() => setIsAsking(false)}
        />
      )}
      <ConfirmDialog
        open={Boolean(cancelling)}
        title="Take back this request?"
        message="You can still ask again later, within the return period."
        confirmLabel="Take it back"
        cancelLabel="Keep it"
        onConfirm={() => {
          if (cancelling)
            cancelReturn({ orderId: order.id, id: cancelling.id });
          setCancelling(null);
        }}
        onCancel={() => setCancelling(null)}
      />
    </Paper>
  );
}

const nextSteps: Record<ReturnRequest["status"], string> = {
  Requested: "We'll look at it soon, and email you what to do.",
  Approved:
    "Send the items back, with your order number in the parcel. We'll refund you once they arrive.",
  Rejected: "",
  Refunded: "It can take 5 to 10 days before the money is on your card.",
};

function ReturnSummary({
  request,
  onCancel,
}: {
  request: ReturnRequest;
  onCancel: () => void;
}) {
  const reason =
    returnReasons.find((x) => x.value === request.reason)?.label ??
    request.reason;

  return (
    <article>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1,
        }}
      >
        <ReturnStatusChip status={request.status} />
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Asked {showDay(request.createdAt)}
        </Typography>
      </Box>

      <Box
        component="ul"
        sx={{ listStyle: "none", p: 0, my: 1.5, display: "grid", gap: 1 }}
      >
        {request.items.map((item) => (
          <Box
            component="li"
            key={item.orderItemId}
            sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
          >
            <ProductPhoto
              src={item.pictureUrl}
              size={40}
            />
            <Typography sx={{ flexGrow: 1 }}>
              {item.name}
              {item.quantity > 1 && ` × ${item.quantity}`}
            </Typography>
          </Box>
        ))}
      </Box>

      <Typography variant="body2">
        <strong>Why:</strong> {reason}
        {request.note && ` – ${request.note}`}
      </Typography>
      {request.status !== "Rejected" && (
        <Typography
          variant="body2"
          sx={{ mt: 0.5 }}
        >
          <strong>
            {request.status === "Refunded" ? "Refunded" : "Refund"}:
          </strong>{" "}
          {currencyFormat(request.refund)}
          {request.refundedAt && `, ${showDay(request.refundedAt)}`}
        </Typography>
      )}

      {request.answer && (
        <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
          <Typography
            variant="body2"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              fontWeight: 700,
            }}
          >
            <Storefront sx={{ fontSize: 18 }} />
            From Re-Store
          </Typography>
          <Typography
            variant="body2"
            sx={{ mt: 0.5, whiteSpace: "pre-line", overflowWrap: "anywhere" }}
          >
            {request.answer}
          </Typography>
        </Box>
      )}

      {nextSteps[request.status] && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1.5 }}
        >
          {nextSteps[request.status]}
        </Typography>
      )}

      {request.status === "Requested" && (
        <Button
          color="inherit"
          size="small"
          onClick={onCancel}
          sx={{ mt: 1, ml: -0.75 }}
        >
          Take back this request
        </Button>
      )}
    </article>
  );
}
