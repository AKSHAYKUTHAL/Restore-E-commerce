import { Chip, type SxProps } from "@mui/material";
import { getPercentOff } from "../../../lib/merchandising";

type Props = {
  price: number;
  originalPrice: number;
  sx?: SxProps;
};

export default function SaleChip({ price, originalPrice, sx }: Props) {
  return (
    <Chip
      size="small"
      label={`${getPercentOff(price, originalPrice)}% off`}
      sx={{
        bgcolor: "var(--jacket)",
        color: "var(--night)",
        fontWeight: 800,
        ...sx,
      }}
    />
  );
}
