import { Close } from "@mui/icons-material";
import {
  Box,
  Button,
  Drawer,
  IconButton,
  LinearProgress,
  Skeleton,
  Typography,
} from "@mui/material";
import { Link } from "react-router-dom";
import { setCartOpen } from "../../app/layout/uiSlice";
import LoadError from "../../app/shared/components/LoadError";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import { useCart } from "../../lib/hooks/useCart";
import { currencyFormat } from "../../lib/util";
import CartItem from "./CartItem";

// Delivery is free when the subtotal is above $100 (same rule as the API)
const FREE_DELIVERY_OVER = 10000;

export default function CartDrawer() {
  const open = useAppSelector((state) => state.ui.cartOpen);
  const dispatch = useAppDispatch();
  const { cart, subtotal, exceedsStock, isLoading, isError, refetch } =
    useCart();
  const close = () => dispatch(setCartOpen(false));

  const items = cart?.items ?? [];
  const remaining = FREE_DELIVERY_OVER + 1 - subtotal;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={close}
      slotProps={{
        paper: {
          "aria-label": "Cart",
          sx: { width: { xs: "100%", sm: 440 }, p: 3 },
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
        <Typography
          variant="h4"
          component="h2"
          sx={{ flexGrow: 1 }}
        >
          Your cart
        </Typography>
        <IconButton
          aria-label="Close cart"
          onClick={close}
        >
          <Close />
        </IconButton>
      </Box>

      {isLoading ? (
        <Skeleton
          variant="rounded"
          height={96}
        />
      ) : isError && !cart ? (
        <LoadError
          message="Your cart didn't load"
          onRetry={refetch}
        />
      ) : items.length === 0 ? (
        <Box sx={{ my: "auto", textAlign: "center" }}>
          <Typography
            color="text.secondary"
            sx={{ mb: 3 }}
          >
            Nothing in here yet.
          </Typography>
          <Button
            component={Link}
            to="/catalog"
            onClick={close}
            variant="contained"
            size="large"
          >
            Shop the gear
          </Button>
        </Box>
      ) : (
        <>
          <Typography variant="body2">
            {remaining > 0
              ? `Add ${currencyFormat(remaining)} more for free delivery`
              : "Your order ships free"}
          </Typography>
          <LinearProgress
            variant="determinate"
            aria-label="Progress to free delivery"
            value={Math.min((subtotal / FREE_DELIVERY_OVER) * 100, 100)}
            sx={{
              my: 1,
              height: 6,
              flexShrink: 0,
              borderRadius: 3,
              bgcolor: "divider",
              "& .MuiLinearProgress-bar": {
                bgcolor: "var(--jacket)",
                borderRadius: 3,
              },
            }}
          />

          <Box sx={{ flexGrow: 1, overflowY: "auto", mx: -3, px: 3 }}>
            {items.map((item) => (
              <CartItem
                key={item.productId}
                item={item}
              />
            ))}
          </Box>

          <Box
            sx={{ display: "flex", justifyContent: "space-between", py: 2.5 }}
          >
            <Typography variant="h6">Subtotal</Typography>
            <Typography variant="h6">{currencyFormat(subtotal)}</Typography>
          </Box>
          <Button
            component={Link}
            to="/checkout"
            disabled={exceedsStock}
            onClick={close}
            variant="contained"
            size="large"
          >
            Checkout
          </Button>
          <Button
            component={Link}
            to="/cart"
            onClick={close}
            color="inherit"
            sx={{ mt: 1 }}
          >
            View cart
          </Button>
        </>
      )}
    </Drawer>
  );
}
