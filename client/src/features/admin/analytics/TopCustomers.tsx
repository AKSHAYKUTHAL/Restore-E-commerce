import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import type { TopCustomer } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import { findOrders, nameLink, panelTable } from "./listStyles";

type Props = {
  customers: TopCustomer[];
};

// Phones have no room for it
const fromTablet = { display: { xs: "none", sm: "table-cell" } };

export default function TopCustomers({ customers }: Props) {
  const renderTable = () => (
    <TableContainer>
      <Table sx={panelTable}>
        <TableHead>
          <TableRow>
            <TableCell>Customer</TableCell>
            <TableCell sx={fromTablet}>Last order</TableCell>
            <TableCell align="right">Orders</TableCell>
            <TableCell align="right">Sales</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {customers.map((customer) => (
            <TableRow key={customer.email}>
              <TableCell sx={{ overflowWrap: "anywhere" }}>
                <Typography
                  component={Link}
                  to={findOrders(customer.email)}
                  sx={nameLink}
                >
                  {customer.name}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {customer.email}
                </Typography>
              </TableCell>
              <TableCell sx={fromTablet}>
                {format(customer.lastOrder, "d MMM yyyy")}
              </TableCell>
              <TableCell align="right">{customer.orders}</TableCell>
              <TableCell
                align="right"
                sx={{ fontWeight: 700 }}
              >
                {formatMoney(customer.sales)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Panel
      title="Top customers"
      description="Who spent the most in this period."
    >
      {customers.length === 0 ? (
        <Typography color="text.secondary">
          Nobody bought anything in this period.
        </Typography>
      ) : (
        renderTable()
      )}
    </Panel>
  );
}
