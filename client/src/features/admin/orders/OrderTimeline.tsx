import { Box, Typography } from "@mui/material";
import { format } from "date-fns";
import type { IOrder } from "../../../app/models/order";

type Step = {
  label: string;
  // Not there yet without one, unless it is done
  date?: string | null;
  isDone: boolean;
  isBad?: boolean;
  note?: string;
};

function getSteps(order: IOrder): Step[] {
  const { orderStatus: status, orderDate, shippedAt, deliveredAt } = order;
  const placed = { label: "Placed", date: orderDate, isDone: true };

  if (status === "Pending")
    return [placed, { label: "Waiting for payment", isDone: false }];
  if (status === "PaymentFailed")
    return [placed, { label: "Payment failed", isDone: true, isBad: true }];
  if (status === "PaymentMismatch")
    return [
      placed,
      { label: "Paid another amount", isDone: true, isBad: true },
    ];

  const tracking = [order.carrier, order.trackingNumber]
    .filter(Boolean)
    .join(" ");
  const steps = [
    placed,
    { label: "Paid", isDone: true },
    {
      label: "Shipped",
      date: shippedAt,
      isDone: !!shippedAt,
      note: tracking ? `Tracking: ${tracking}` : undefined,
    },
    { label: "Delivered", date: deliveredAt, isDone: !!deliveredAt },
  ];

  return status === "Refunded"
    ? [
        // What didn't happen before the refund won't happen anymore
        ...steps.filter((x) => x.isDone),
        { label: "Refunded", date: order.refundedAt, isDone: true, isBad: true },
      ]
    : steps;
}

/** What happened to an order so far, and what comes next. */
export default function OrderTimeline({ order }: { order: IOrder }) {
  const steps = getSteps(order);

  return (
    <Box
      component="ol"
      aria-label="Progress"
      sx={{ listStyle: "none", m: 0, p: 0 }}
    >
      {steps.map(({ label, date, isDone, isBad, note }, index) => {
        const color = isBad
          ? "error.main"
          : isDone
            ? "success.main"
            : "text.secondary";
        const isLast = index === steps.length - 1;

        return (
          <Box
            key={label}
            component="li"
            sx={{
              position: "relative",
              pl: 3.5,
              pb: isLast ? 0 : 2,
              "&::before": {
                content: '""',
                position: "absolute",
                left: 2,
                top: 6,
                width: 12,
                height: 12,
                borderRadius: "50%",
                border: 2,
                borderColor: color,
                bgcolor: isDone ? color : "transparent",
              },
              ...(!isLast && {
                "&::after": {
                  content: '""',
                  position: "absolute",
                  left: 7,
                  top: 22,
                  bottom: -2,
                  width: 2,
                  bgcolor: "divider",
                },
              }),
            }}
          >
            <Typography
              component="span"
              color={isDone ? undefined : "text.secondary"}
              sx={{ fontWeight: isDone ? 700 : 500 }}
            >
              {label}
            </Typography>
            {date && (
              <Typography
                component="span"
                variant="body2"
                color="text.secondary"
                sx={{ ml: 1 }}
              >
                {format(date, "d MMM yyyy, HH:mm")}
              </Typography>
            )}
            {note && (
              <Typography
                variant="body2"
                sx={{ overflowWrap: "anywhere" }}
              >
                {note}
              </Typography>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
