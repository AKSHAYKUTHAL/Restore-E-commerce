import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { Link, useNavigate } from "react-router-dom";
import type { IOrder } from "../../../app/models/order";
import { currencyFormat } from "../../../lib/util";
import OrderStatusChip from "../../orders/OrderStatusChip";
import { listTable } from "../components/listTable";
import { countItems } from "./countItems";
import OrderPhotos from "./OrderPhotos";

export default function OrderTable({ orders }: { orders: IOrder[] }) {
  const navigate = useNavigate();

  return (
    <TableContainer>
      <Table sx={listTable}>
        <TableHead>
          <TableRow>
            <TableCell>Order</TableCell>
            <TableCell>Customer</TableCell>
            <TableCell>Items</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((order) => {
            const url = `/admin/orders/${order.id}`;
            return (
              <TableRow
                key={order.id}
                // The link is for keyboards, and this makes the whole row clickable
                onClick={() => navigate(url)}
                sx={{ cursor: "pointer" }}
              >
                <TableCell>
                  <Box
                    component={Link}
                    to={url}
                    onClick={(e) => e.stopPropagation()}
                    sx={{
                      color: "inherit",
                      fontWeight: 700,
                      textDecoration: "none",
                      "tr:hover &": { textDecoration: "underline" },
                    }}
                  >
                    #{order.id}
                  </Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {format(order.orderDate, "d MMM yyyy, HH:mm")}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={{ fontWeight: 600 }}>
                    {order.shippingAddress.name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    {order.buyerEmail}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <OrderPhotos items={order.orderItems} />
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      noWrap
                    >
                      {countItems(order.orderItems)}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <OrderStatusChip status={order.orderStatus} />
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700 }}
                >
                  {currencyFormat(order.total)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
