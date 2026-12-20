import { MenuItem, TextField, type TextFieldProps } from "@mui/material";
import type { AdminStockReason } from "../../../app/models/admin";
import { adminReasons } from "../../../lib/stockReasons";

type Props = {
  // What is saved when nothing is chosen
  fallback?: "Changed" | "Import";
  // Without a value, the form reads the choice from the field's name
  value?: AdminStockReason;
  onReasonChange?: (reason: AdminStockReason) => void;
} & Omit<TextFieldProps, "value" | "onChange">;

/** Why the stock changes, for the stock history. */
export default function ReasonSelect({
  fallback = "Changed",
  value,
  onReasonChange,
  ...props
}: Props) {
  return (
    <TextField
      select
      label="Reason for the stock change"
      defaultValue={value === undefined ? fallback : undefined}
      value={value}
      onChange={(e) => onReasonChange?.(e.target.value as AdminStockReason)}
      {...props}
    >
      <MenuItem value={fallback}>
        {fallback === "Import" ? "File import" : "No reason"}
      </MenuItem>
      {adminReasons.map((x) => (
        <MenuItem
          key={x.value}
          value={x.value}
        >
          {x.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
