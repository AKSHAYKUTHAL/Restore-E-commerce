import { ExpandMore } from "@mui/icons-material";
import {
  Box,
  Button,
  Collapse,
  Divider,
  Paper,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { useState } from "react";
import OrderLine from "../../app/shared/components/OrderLine";
import OrderTotals from "../../app/shared/components/OrderTotals";
import { useCart } from "../../lib/hooks/useCart";
import { getShortage } from "../../lib/stock";
import { currencyFormat } from "../../lib/util";
import VoucherForm from "./VoucherForm";

export default function CheckoutSummary() {
  const { cart, subtotal, deliveryFee, discount, voucherShortBy, total } =
    useCart();
  const isWide = useMediaQuery((theme: Theme) => theme.breakpoints.up("md"));
  const [open, setOpen] = useState(false);

  return (
    <Paper
      component="aside"
      aria-label="Order summary"
      elevation={0}
      sx={{
        p: { xs: 2, md: 3 },
        borderRadius: 3,
        position: { md: "sticky" },
        top: { md: 96 },
      }}
    >
      {isWide ? (
        <Typography
          variant="h5"
          component="h2"
        >
          Your order
        </Typography>
      ) : (
        <Button
          fullWidth
          color="inherit"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          endIcon={
            <ExpandMore
              sx={{
                transform: open ? "rotate(180deg)" : "none",
                transition: "transform .2s",
              }}
            />
          }
          sx={{ px: 1 }}
        >
          <Box sx={{ flexGrow: 1, textAlign: "left" }}>Your order</Box>
          {currencyFormat(total)}
        </Button>
      )}

      <Collapse in={isWide || open}>
        <Box
          component="ul"
          sx={{
            listStyle: "none",
            p: 0,
            my: 2,
            maxHeight: { md: "38vh" },
            overflowY: "auto",
          }}
        >
          {cart?.items.map((item) => (
            <OrderLine
              key={item.productId}
              item={item}
              problem={getShortage(item)}
            />
          ))}
        </Box>
        <VoucherForm
          coupon={cart?.coupon}
          shortBy={voucherShortBy}
        />
        <Divider sx={{ my: 2.5 }} />
        <OrderTotals
          subtotal={subtotal}
          discount={discount}
          deliveryFee={deliveryFee}
          total={total}
          voucher={discount > 0 ? cart?.coupon?.promotionCode : null}
        />
      </Collapse>
    </Paper>
  );
}
