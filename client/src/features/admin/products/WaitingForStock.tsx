import { NotificationsActiveOutlined } from "@mui/icons-material";
import { Typography } from "@mui/material";

/** How many customers asked to hear when a product is back in stock. */
export default function WaitingForStock({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <Typography
      variant="caption"
      color="text.secondary"
      title="They get an email when you add stock"
      sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.25 }}
    >
      <NotificationsActiveOutlined sx={{ fontSize: 14 }} />
      {count} waiting for it
    </Typography>
  );
}
