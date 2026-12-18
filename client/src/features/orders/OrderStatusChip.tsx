import { Chip } from "@mui/material";
import { getOrderStatus } from "../../lib/orderStatus";

type Props = {
  status: string;
};

export default function OrderStatusChip({ status }: Props) {
  const { label, color } = getOrderStatus(status);

  return (
    <Chip
      label={label}
      color={color}
      size="small"
      sx={{ fontWeight: 700 }}
    />
  );
}
