import { Box } from "@mui/material";
import { currencyFormat } from "../../../lib/util";

type Props = {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  // The voucher's code, shown beside the discount
  voucher?: string | null;
};

export default function OrderTotals({
  subtotal,
  discount,
  deliveryFee,
  total,
  voucher,
}: Props) {
  return (
    <Box
      component="dl"
      sx={{
        display: "grid",
        gridTemplateColumns: "1fr auto",
        rowGap: 1.25,
        m: 0,
        "& dt": { color: "text.secondary" },
        "& dd": { m: 0, textAlign: "right" },
      }}
    >
      <dt>Subtotal</dt>
      <dd>{currencyFormat(subtotal)}</dd>
      {discount > 0 && (
        <>
          <dt>Discount{voucher && ` (${voucher})`}</dt>
          <Box
            component="dd"
            sx={{ color: "success.main", fontWeight: 700 }}
          >
            -{currencyFormat(discount)}
          </Box>
        </>
      )}
      <dt>Delivery</dt>
      <dd>{deliveryFee === 0 ? "Free" : currencyFormat(deliveryFee)}</dd>
      <Box
        sx={{
          gridColumn: "1 / -1",
          display: "flex",
          justifyContent: "space-between",
          borderTop: 1,
          borderColor: "divider",
          pt: 2,
          mt: 0.75,
          fontSize: "1.25rem",
          fontWeight: 800,
          "& dt": { color: "text.primary" },
        }}
      >
        <dt>Total</dt>
        <dd>{currencyFormat(total)}</dd>
      </Box>
    </Box>
  );
}
