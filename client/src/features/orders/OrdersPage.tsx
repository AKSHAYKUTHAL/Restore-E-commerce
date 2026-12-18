import {
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import LoadError from "../../app/shared/components/LoadError";
import { useFetchOrdersQuery } from "./orderApi";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { currencyFormat } from "../../lib/util";

export default function OrdersPage() {
  const { data: orders, isLoading, refetch } = useFetchOrdersQuery();
  const navigate = useNavigate();

  if (isLoading) return <Typography variant="h5">Loading orders...</Typography>;

  if (!orders)
    return (
      <LoadError
        message="Your orders didn't load"
        onRetry={refetch}
      />
    );

  if (orders.length === 0)
    return <Typography variant="h5">No orders yet</Typography>;

  return (
    <Container maxWidth="md">
      <Typography
        variant="h5"
        align="center"
        gutterBottom
      >
        My orders
      </Typography>
      <Paper sx={{ borderRadius: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell align="center">Order</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((order) => (
              <TableRow
                key={order.id}
                hover
                onClick={() => navigate(`/orders/${order.id}`)}
                style={{ cursor: "pointer" }}
              >
                <TableCell align="center"># {order.id}</TableCell>
                <TableCell>{format(order.orderDate, "dd MMM yyyy")}</TableCell>
                <TableCell>{currencyFormat(order.total)}</TableCell>
                <TableCell>{order.orderStatus}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Container>
  );
}
