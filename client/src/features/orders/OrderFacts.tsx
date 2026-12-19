import { Box } from "@mui/material";
import { format } from "date-fns";
import type { IOrder } from "../../app/models/order";
import { getOrderStatus } from "../../lib/orderStatus";
import { formatAddressString, formatPaymentString } from "../../lib/util";

type Props = {
  order: IOrder;
  // For admins, who need to know more
  extra?: { label: string; value: string }[];
};

/** Who, when and how, shown on the confirmation page and the order page. */
export default function OrderFacts({ order, extra = [] }: Props) {
  const { isPaid } = getOrderStatus(order.orderStatus);
  const facts = [
    { label: "Order", value: `#${order.id}` },
    { label: "Placed", value: format(order.orderDate, "d MMM yyyy, HH:mm") },
    {
      label: isPaid ? "Paid with" : "Card",
      value: formatPaymentString(order.paymentSummary),
    },
    ...(order.refundedAt
      ? [
          {
            label: "Refunded",
            value: format(order.refundedAt, "d MMM yyyy, HH:mm"),
          },
        ]
      : []),
    { label: "Deliver to", value: formatAddressString(order.shippingAddress) },
    ...extra,
  ];

  return (
    <Box
      component="dl"
      sx={{
        display: "grid",
        gridTemplateColumns: "auto 1fr",
        gap: "10px 28px",
        my: 4,
        "& dt": { color: "text.secondary" },
        "& dd": { m: 0, fontWeight: 600, overflowWrap: "anywhere" },
      }}
    >
      {facts.map(({ label, value }) => (
        <Box
          key={label}
          sx={{ display: "contents" }}
        >
          <dt>{label}</dt>
          <dd>{value}</dd>
        </Box>
      ))}
    </Box>
  );
}
