import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import type { SalesPoint } from "../../../app/models/admin";
import { formatMoney, formatPointDate } from "../../../lib/salesFormat";

type Props = {
  points: SalesPoint[];
  daysPerPoint: number;
  showProfit: boolean;
};

/** The same numbers as the chart, newest first. */
export default function SalesTable({
  points,
  daysPerPoint,
  showProfit,
}: Props) {
  return (
    <TableContainer
      tabIndex={0}
      sx={{ maxHeight: 330 }}
    >
      <Table
        size="small"
        stickyHeader
        sx={{ fontVariantNumeric: "tabular-nums" }}
      >
        <TableHead>
          <TableRow>
            <TableCell>{daysPerPoint === 1 ? "Day" : "Week"}</TableCell>
            <TableCell align="right">Orders</TableCell>
            <TableCell align="right">Sales</TableCell>
            {showProfit && <TableCell align="right">Profit</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {points.toReversed().map((point) => (
            <TableRow key={point.date}>
              <TableCell>{formatPointDate(point.date, daysPerPoint)}</TableCell>
              <TableCell align="right">{point.orders}</TableCell>
              <TableCell align="right">{formatMoney(point.sales)}</TableCell>
              {showProfit && (
                <TableCell align="right">{formatMoney(point.profit)}</TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
