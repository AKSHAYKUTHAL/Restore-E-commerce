import { Box, Typography, useTheme } from "@mui/material";
import type { CustomerSummary } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import Change from "./Change";
import { chartColors } from "./chartColors";

type Props = {
  current: CustomerSummary;
  previous: CustomerSummary;
  days: number;
};

/** How many customers came for the first time, and how many came back. */
export default function CustomerMix({ current, previous, days }: Props) {
  const { palette } = useTheme();
  const color = chartColors[palette.mode].sales;
  const total = current.newCustomers + current.returningCustomers;

  const groups = [
    {
      label: "New",
      count: current.newCustomers,
      before: previous.newCustomers,
      sales: current.newSales,
      opacity: 1,
    },
    {
      label: "Returning",
      count: current.returningCustomers,
      before: previous.returningCustomers,
      sales: current.returningSales,
      opacity: 0.45,
    },
  ];

  const renderGroups = () => (
    <>
      <Box
        aria-hidden
        sx={{ display: "flex", gap: "2px", height: 14, my: 2.5 }}
      >
        {groups
          .filter((x) => x.count > 0)
          .map(({ label, count, opacity }) => (
            <Box
              key={label}
              sx={{ bgcolor: color, opacity, borderRadius: 1, minWidth: 6 }}
              style={{ flexGrow: count }}
            />
          ))}
      </Box>
      <Box
        component="dl"
        sx={{
          m: 0,
          display: "grid",
          gap: 3,
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
        }}
      >
        {groups.map(({ label, count, before, sales, opacity }) => (
          <div key={label}>
            <Typography
              component="dt"
              color="text.secondary"
              sx={{ display: "flex", alignItems: "center", gap: 1 }}
            >
              <Box
                component="span"
                aria-hidden
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: 0.5,
                  bgcolor: color,
                  opacity,
                }}
              />
              {label}
            </Typography>
            <Box
              component="dd"
              sx={{ m: 0 }}
            >
              <Typography sx={{ fontSize: "2.2rem", fontWeight: 700 }}>
                {count.toLocaleString("en-US")}
              </Typography>
              <Typography variant="body2">
                {formatMoney(sales)} in sales
              </Typography>
              <Change
                current={count}
                previous={before}
                days={days}
              />
            </Box>
          </div>
        ))}
      </Box>
    </>
  );

  return (
    <Panel
      title="New and returning customers"
      description="Returning customers had already bought something before this period."
    >
      {total === 0 ? (
        <Typography color="text.secondary">
          Nobody bought anything in this period.
        </Typography>
      ) : (
        renderGroups()
      )}
    </Panel>
  );
}
