import { Chip } from "@mui/material";
import type { ReturnStatus } from "../../app/models/returns";

const statuses: Record<
  ReturnStatus,
  { label: string; color: "warning" | "info" | "default" | "success" }
> = {
  Requested: { label: "Waiting for the shop", color: "warning" },
  Approved: { label: "Approved, send it back", color: "info" },
  Rejected: { label: "Not accepted", color: "default" },
  Refunded: { label: "Refunded", color: "success" },
};

type Props = {
  status: ReturnStatus;
  // Admins read it from the shop's side
  forAdmin?: boolean;
};

export default function ReturnStatusChip({ status, forAdmin }: Props) {
  const { label, color } = statuses[status];
  const adminLabels: Partial<Record<ReturnStatus, string>> = {
    Requested: "To decide",
    Approved: "Waiting for the parcel",
    Rejected: "Refused",
  };

  return (
    <Chip
      size="small"
      color={color}
      variant={status === "Rejected" ? "outlined" : "filled"}
      label={(forAdmin && adminLabels[status]) || label}
    />
  );
}
