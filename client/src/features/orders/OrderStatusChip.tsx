import StatusLabel from "../../app/shared/components/StatusLabel";
import { getOrderStatus } from "../../lib/orderStatus";

type Props = {
  status: string;
};

export default function OrderStatusChip({ status }: Props) {
  const { label, color } = getOrderStatus(status);

  return (
    <StatusLabel
      label={label}
      color={color}
    />
  );
}
