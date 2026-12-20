import { Box, Paper, Typography, useTheme } from "@mui/material";
import type { Analytics, SalesSummary } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import Change from "./Change";
import { chartColors } from "./chartColors";
import Sparkline from "./Sparkline";

type Props = {
  data: Analytics;
  days: number;
};

const getAverage = ({ sales, orders }: { sales: number; orders: number }) =>
  orders === 0 ? null : Math.round(sales / orders);

const count = (value: number) => value.toLocaleString("en-US");

/** The numbers to see first, each with its course over the period. */
export default function KeyNumbers({ data, days }: Props) {
  const { palette } = useTheme();
  const { current, previous, points } = data;
  const colors = chartColors[palette.mode];
  const average = getAverage(current);

  const getMargin = ({ profit, salesWithCost }: SalesSummary) =>
    profit !== null && salesWithCost > 0
      ? `${Math.round((profit / salesWithCost) * 100)}% of sales`
      : undefined;

  const numbers = [
    {
      label: "Sales",
      value: formatMoney(current.sales),
      now: current.sales,
      before: previous.sales,
      values: points.map((x) => x.sales),
    },
    {
      label: "Profit",
      value:
        current.profit === null ? "Not known" : formatMoney(current.profit),
      now: current.profit,
      before: previous.profit,
      note: getMargin(current),
      values: points.map((x) => x.profit),
      color: colors.profit,
    },
    {
      label: "Paid orders",
      value: count(current.orders),
      now: current.orders,
      before: previous.orders,
      values: points.map((x) => x.orders),
    },
    {
      label: "Average order",
      value: average === null ? "None yet" : formatMoney(average),
      now: average,
      before: getAverage(previous),
      values: points.map((x) => getAverage(x) ?? 0),
    },
    {
      label: "Items sold",
      value: count(current.itemsSold),
      now: current.itemsSold,
      before: previous.itemsSold,
      values: points.map((x) => x.items),
    },
  ];

  return (
    <Box
      component="dl"
      aria-label="Key numbers"
      sx={{ m: 0, display: "flex", flexWrap: "wrap", gap: { xs: 1.5, md: 2 } }}
    >
      {numbers.map(({ label, value, now, before, note, values, color }) => (
        <Paper
          key={label}
          elevation={0}
          sx={{
            flex: { xs: "1 1 150px", md: "1 1 176px" },
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            p: { xs: 1.75, md: 2.25 },
            borderRadius: 3,
          }}
        >
          <Typography
            component="dt"
            variant="body2"
            color="text.secondary"
            sx={{ fontWeight: 600 }}
          >
            {label}
          </Typography>
          <Box
            component="dd"
            sx={{
              flexGrow: 1,
              display: "flex",
              flexDirection: "column",
              m: 0,
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: "1.35rem", md: "1.6rem" },
                fontWeight: 800,
                letterSpacing: "-0.02em",
                lineHeight: 1.35,
              }}
            >
              {value}
            </Typography>
            {now !== null && (
              <Change
                current={now}
                previous={before}
                days={days}
              />
            )}
            {note && (
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {note}
              </Typography>
            )}
            {now !== null && (
              <Sparkline
                values={values}
                color={color ?? colors.sales}
              />
            )}
          </Box>
        </Paper>
      ))}
    </Box>
  );
}
