import { Button, Paper, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useCart } from "../../../lib/hooks/useCart";
import OrderTotals from "./OrderTotals";

export default function OrderSummary() {
  const { subtotal, deliveryFee, discount, total, exceedsStock } = useCart();

  return (
    <Paper
      elevation={0}
      sx={{ p: 3, borderRadius: 3 }}
    >
      <Typography
        variant="h5"
        component="h2"
        sx={{ mb: 2.5 }}
      >
        Order summary
      </Typography>
      <OrderTotals
        subtotal={subtotal}
        discount={discount}
        deliveryFee={deliveryFee}
        total={total}
      />
      {deliveryFee > 0 && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 2 }}
        >
          Delivery is free on orders over $100.
        </Typography>
      )}
      <Button
        component={Link}
        to="/checkout"
        disabled={exceedsStock}
        variant="contained"
        size="large"
        fullWidth
        sx={{ mt: 3 }}
      >
        Checkout
      </Button>
      <Button
        component={Link}
        to="/catalog"
        color="inherit"
        fullWidth
        sx={{ mt: 1 }}
      >
        Continue shopping
      </Button>
    </Paper>
  );
}
