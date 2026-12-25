import { Box, Button, TextField, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import type { ICoupon } from "../../app/models/cart";
import { currencyFormat } from "../../lib/util";
import { getErrorMessage } from "../../lib/getErrorMessage";
import { useAddCouponMutation, useRemoveCouponMutation } from "../cart/cartApi";

type Props = {
  coupon?: ICoupon | null;
  // How much more the cart needs before the voucher gives its discount
  shortBy?: number;
};

export default function VoucherForm({ coupon, shortBy = 0 }: Props) {
  const [code, setCode] = useState("");
  const [addCoupon, { isLoading: isAdding, error, reset }] =
    useAddCouponMutation();
  const [removeCoupon, { isLoading: isRemoving }] = useRemoveCouponMutation();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const { error } = await addCoupon(encodeURIComponent(code.trim()));
    // A rejected code stays in the field, so a typo can be corrected
    if (!error) setCode("");
  };

  if (coupon) {
    const saving = coupon.percentOff
      ? `${coupon.percentOff}% off`
      : `${currencyFormat(coupon.amountOff ?? 0)} off`;

    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Typography
          sx={{
            flexGrow: 1,
            color: shortBy > 0 ? "warning.main" : "success.main",
          }}
        >
          <strong>{coupon.promotionCode}</strong>{" "}
          {shortBy > 0
            ? `gives ${saving} when you spend ${currencyFormat(shortBy)} more`
            : `applied, ${saving}`}
        </Typography>
        <Button
          size="small"
          color="inherit"
          disabled={isRemoving}
          onClick={() => removeCoupon()}
        >
          Remove
        </Button>
      </Box>
    );
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}
    >
      <TextField
        label="Voucher code"
        size="small"
        fullWidth
        value={code}
        onChange={(event) => {
          setCode(event.target.value);
          if (error) reset();
        }}
        error={!!error}
        helperText={error && getErrorMessage(error, "That code didn't work")}
      />
      <Button
        type="submit"
        variant="outlined"
        color="inherit"
        disabled={isAdding || !code.trim()}
        sx={{ height: 40 }}
      >
        Apply
      </Button>
    </Box>
  );
}
