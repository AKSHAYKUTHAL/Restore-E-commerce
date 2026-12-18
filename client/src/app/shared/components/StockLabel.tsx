import { Box } from "@mui/material";
import { getStockStatus } from "../../../lib/stock";

type Props = {
  stock: number;
};

export default function StockLabel({ stock }: Props) {
  const { label, color } = getStockStatus(stock);

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        color: `${color}.main`,
        fontWeight: 700,
        whiteSpace: "nowrap",
        "&::before": {
          content: '""',
          width: 9,
          height: 9,
          borderRadius: "50%",
          bgcolor: "currentColor",
        },
      }}
    >
      {label}
    </Box>
  );
}
