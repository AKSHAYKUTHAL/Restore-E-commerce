import { Box, Typography } from "@mui/material";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import type { IOrder } from "../../../app/models/order";
import { currencyFormat } from "../../../lib/util";
import OrderStatusChip from "../../orders/OrderStatusChip";
import { cardList } from "../components/listTable";
import { countItems } from "./countItems";
import OrderPhotos from "./OrderPhotos";

/** The orders on screens that are too small for a table. */
export default function OrderCards({ orders }: { orders: IOrder[] }) {
  return (
    <Box
      component="ul"
      aria-label="Orders"
      sx={cardList}
    >
      {orders.map((order) => (
        <li key={order.id}>
          <Box
            component={Link}
            to={`/admin/orders/${order.id}`}
            sx={{ display: "block", color: "inherit", textDecoration: "none" }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Typography sx={{ fontWeight: 700 }}>
                #{order.id} {order.shippingAddress.name}
              </Typography>
              <Typography sx={{ fontWeight: 800 }}>
                {currencyFormat(order.total)}
              </Typography>
            </Box>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ overflowWrap: "anywhere" }}
            >
              {format(order.orderDate, "d MMM yyyy, HH:mm")}
              <br />
              {order.buyerEmail}
            </Typography>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 1.25,
                mt: 1.25,
              }}
            >
              <OrderPhotos items={order.orderItems} />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ flexGrow: 1 }}
              >
                {countItems(order.orderItems)}
              </Typography>
              <OrderStatusChip status={order.orderStatus} />
            </Box>
          </Box>
        </li>
      ))}
    </Box>
  );
}
