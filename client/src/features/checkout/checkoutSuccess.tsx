import { Box, Button, Grid2, Typography } from "@mui/material";
import { Link, useLocation } from "react-router-dom";
import type { IOrder } from "../../app/models/order";
import { useUserInfoQuery } from "../account/accountApi";
import OrderFacts from "../orders/OrderFacts";
import OrderItems from "../orders/OrderItems";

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

        {/* Stripe confirmed it here, before the order itself is updated */}
        <OrderFacts order={{ ...order, orderStatus: "PaymentReceived" }} />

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
        <OrderItems order={order} />
      </Grid2>
    </Grid2>
  );
}
