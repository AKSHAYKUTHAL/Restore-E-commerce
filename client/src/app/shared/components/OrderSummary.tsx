import {
  Box,
  Typography,
  Divider,
  Button,
  TextField,
  Paper,
} from "@mui/material";
import { currencyFormat } from "../../../lib/util";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../../../lib/hooks/useCart";
import { useState, type FormEvent } from "react";
import {
  useAddCouponMutation,
  useRemoveCouponMutation,
} from "../../../features/cart/cartApi";

export default function OrderSummary() {
  const { cart, subtotal, deliveryFee, discount, total, exceedsStock } =
    useCart();
  const location = useLocation();
  const [code, setCode] = useState("");
  const [addCoupon, { isLoading: addingCoupon }] = useAddCouponMutation();
  const [removeCoupon, { isLoading: removingCoupon }] =
    useRemoveCouponMutation();

  const isCheckout = location.pathname.includes("checkout");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await addCoupon(code.trim());
    setCode("");
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      maxWidth="lg"
      mx="auto"
    >
      <Paper sx={{ mb: 2, p: 3, width: "100%", borderRadius: 3 }}>
        <Typography
          variant="h6"
          component="p"
          fontWeight="bold"
        >
          Order summary
        </Typography>
        <Typography
          variant="body2"
          sx={{ fontStyle: "italic" }}
        >
          Orders over $100 qualify for free delivery!
        </Typography>
        <Box mt={2}>
          <Box
            display="flex"
            justifyContent="space-between"
            mb={1}
          >
            <Typography color="textSecondary">Subtotal</Typography>
            <Typography>{currencyFormat(subtotal)}</Typography>
          </Box>
          <Box
            display="flex"
            justifyContent="space-between"
            mb={1}
          >
            <Typography color="textSecondary">Discount</Typography>
            <Typography color="success">{currencyFormat(discount)}</Typography>
          </Box>
          <Box
            display="flex"
            justifyContent="space-between"
            mb={1}
          >
            <Typography color="textSecondary">Delivery fee</Typography>
            <Typography>{currencyFormat(deliveryFee)}</Typography>
          </Box>
          <Divider sx={{ my: 2 }} />
          <Box
            display="flex"
            justifyContent="space-between"
            mb={1}
          >
            <Typography color="textSecondary">Total</Typography>
            <Typography>{currencyFormat(total)}</Typography>
          </Box>
        </Box>

        <Box mt={2}>
          {!isCheckout && (
            <Button
              component={Link}
              to="/checkout"
              disabled={exceedsStock}
              variant="contained"
              color="primary"
              fullWidth
              sx={{ mb: 1 }}
            >
              Checkout
            </Button>
          )}
          <Button
            component={Link}
            to="/catalog"
            fullWidth
          >
            Continue Shopping
          </Button>
        </Box>
      </Paper>

      {isCheckout && (
        <Paper sx={{ width: "100%", borderRadius: 3, p: 3 }}>
          <form onSubmit={handleSubmit}>
            <Typography
              variant="subtitle1"
              component="label"
            >
              Do you have a voucher code?
            </Typography>

            {cart?.coupon && (
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mt={1}
              >
                <Typography
                  variant="body2"
                  color="success.main"
                >
                  {cart.coupon.promotionCode} applied
                  {cart.coupon.percentOff
                    ? ` (${cart.coupon.percentOff}% off)`
                    : cart.coupon.amountOff
                      ? `(${currencyFormat(cart.coupon.amountOff)})`
                      : ""}
                </Typography>
                <Button
                  size="small"
                  color="error"
                  onClick={() => removeCoupon()}
                  disabled={removingCoupon}
                >
                  Remove
                </Button>
              </Box>
            )}

            <TextField
              label="Voucher code"
              variant="outlined"
              fullWidth
              sx={{ my: 2 }}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={!!cart?.coupon}
            />

            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={!!cart?.coupon || addingCoupon || !code.trim()}
            >
              Apply code
            </Button>
          </form>
        </Paper>
      )}
    </Box>
  );
}
