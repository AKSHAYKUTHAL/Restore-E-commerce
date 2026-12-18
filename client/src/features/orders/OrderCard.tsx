import { Box, Paper, Typography } from "@mui/material";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import type { IOrder } from "../../app/models/order";
import ProductPhoto from "../../app/shared/components/ProductPhoto";
import { currencyFormat } from "../../lib/util";
import OrderStatusChip from "./OrderStatusChip";

const MAX_PHOTOS = 3;

type Props = {
  order: IOrder;
};

export default function OrderCard({ order }: Props) {
  const { orderItems } = order;
  const itemCount = orderItems.reduce((sum, x) => sum + x.quantity, 0);
  const hiddenPhotos = orderItems.length - MAX_PHOTOS;

  return (
    <Paper
      component={Link}
      to={`/orders/${order.id}`}
      viewTransition
      elevation={0}
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr auto", sm: "250px 1fr auto" },
        alignItems: "center",
        gap: 2.5,
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        color: "inherit",
        textDecoration: "none",
        transition: "transform .25s var(--ease), box-shadow .25s var(--ease)",
        "@media (hover: hover)": {
          "&:hover": {
            transform: "translateY(-3px)",
            boxShadow: "0 22px 40px -26px rgb(4 16 40 / .6)",
          },
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          gridColumn: { xs: "1 / -1", sm: "auto" },
        }}
      >
        {orderItems.slice(0, MAX_PHOTOS).map((item) => (
          <ProductPhoto
            key={item.productId}
            src={item.pictureUrl}
            size={68}
          />
        ))}
        {hiddenPhotos > 0 && (
          <Typography
            color="text.secondary"
            sx={{ fontWeight: 700 }}
          >
            +{hiddenPhotos}
          </Typography>
        )}
      </Box>

      <Box>
        <Typography
          variant="h6"
          component="h2"
        >
          Order #{order.id}
        </Typography>
        <Typography color="text.secondary">
          {format(order.orderDate, "d MMM yyyy")}, {itemCount}{" "}
          {itemCount === 1 ? "item" : "items"}
        </Typography>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 1,
        }}
      >
        <Typography sx={{ fontSize: "1.15rem", fontWeight: 800 }}>
          {currencyFormat(order.total)}
        </Typography>
        <OrderStatusChip status={order.orderStatus} />
      </Box>
    </Paper>
  );
}
