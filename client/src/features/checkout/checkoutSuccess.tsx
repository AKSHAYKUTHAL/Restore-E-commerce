import { Box, Button, Grid2, Paper, Typography } from "@mui/material";
import { format } from "date-fns";
import { Link, useLocation } from "react-router-dom";
import type { IOrder } from "../../app/models/order";
import OrderLine from "../../app/shared/components/OrderLine";
import OrderTotals from "../../app/shared/components/OrderTotals";
import { formatAddressString, formatPaymentString } from "../../lib/util";
import { useUserInfoQuery } from "../account/accountApi";

export default function CheckoutSuccess() {
  const { data: user } = useUserInfoQuery();
  const placed = useLocation().state as IOrder | null;
  const order = placed?.buyerEmail === user?.email ? placed : null;

  if (!order)
    return (
      <>
        <Typography
          variant="h2"
          component="h1"
        >
          Looking for an order?
        </Typography>
        <Button
          component={Link}
          to="/orders"
          variant="contained"
          size="large"
          sx={{ mt: 4 }}
        >
          See your orders
        </Button>
      </>
    );

  const details = [
    { label: "Order", value: `#${order.id}` },
    { label: "Placed", value: format(order.orderDate, "d MMM yyyy") },
    { label: "Paid with", value: formatPaymentString(order.paymentSummary) },
    {
      label: "Deliver to",
      value: formatAddressString(order.shippingAddress),
    },
  ];

  return (
    <Grid2
      container
      spacing={{ xs: 4, md: 8 }}
      alignItems="center"
    >
      <Grid2 size={{ xs: 12, md: 6 }}>
        <svg
          className="confirmed"
          viewBox="0 0 72 72"
          width="88"
          height="88"
          aria-hidden
        >
          <circle
            cx="36"
            cy="36"
            r="36"
          />
          <path
            d="M21 37.5 32 48.5 52 26"
            pathLength="1"
          />
        </svg>
        <Typography
          variant="h2"
          component="h1"
          sx={{ mt: 3 }}
        >
          Order confirmed
        </Typography>
        <Typography
          sx={{ mt: 2, fontSize: "1.15rem" }}
          color="text.secondary"
        >
          Thanks, {order.shippingAddress.name}. Your payment went through.
        </Typography>

        <Box
          component="dl"
          sx={{
            display: "grid",
            gridTemplateColumns: "auto 1fr",
            gap: "10px 28px",
            my: 4,
            "& dt": { color: "text.secondary" },
            "& dd": { m: 0, fontWeight: 600 },
          }}
        >
          {details.map(({ label, value }) => (
            <Box
              key={label}
              sx={{ display: "contents" }}
            >
              <dt>{label}</dt>
              <dd>{value}</dd>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          <Button
            component={Link}
            to={`/orders/${order.id}`}
            variant="contained"
            size="large"
          >
            View order
          </Button>
          <Button
            component={Link}
            to="/catalog"
            color="inherit"
            size="large"
          >
            Continue shopping
          </Button>
        </Box>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 3 }}
        >
          Re-Store is a demo shop, so nothing will be delivered.
        </Typography>
      </Grid2>

      <Grid2 size={{ xs: 12, md: 6 }}>
        <Paper
          elevation={0}
          sx={{ p: 3, borderRadius: 3 }}
        >
          <Typography
            variant="h5"
            component="h2"
          >
            What you ordered
          </Typography>
          <Box
            component="ul"
            sx={{ listStyle: "none", p: 0, my: 2 }}
          >
            {order.orderItems.map((item) => (
              <OrderLine
                key={item.productId}
                item={item}
              />
            ))}
          </Box>
          <OrderTotals
            subtotal={order.subtotal}
            discount={order.discount}
            deliveryFee={order.deliveryFee}
            total={order.total}
          />
        </Paper>
      </Grid2>
    </Grid2>
  );
}
