import {
  Box,
  Button,
  Grid2,
  Paper,
  Skeleton,
  Typography,
} from "@mui/material";
import { useState } from "react";
import ChoiceChips from "../../../app/shared/components/ChoiceChips";
import LoadError from "../../../app/shared/components/LoadError";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { formatMoney } from "../../../lib/salesFormat";
import { useFetchAnalyticsQuery } from "../adminApi";
import BestSellers from "./BestSellers";
import Change from "./Change";
import KeyNumbers from "./KeyNumbers";
import NeedsAttention from "./NeedsAttention";
import SalesChart from "./SalesChart";
import SalesTable from "./SalesTable";

const periods = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  // Exactly 52 weeks, because this long a period is shown per week
  { value: "364", label: "1 year" },
];

export default function DashboardPage() {
  const { filters, setFilters } = useUrlFilters({ days: "30" });
  const days = periods.some((x) => x.value === filters.days)
    ? Number(filters.days)
    : 30;
  const [asTable, setAsTable] = useState(false);

  // While another period loads, "data" is still the previous one
  const { data, currentData, isLoading, isFetching, isError, refetch } =
    useFetchAnalyticsQuery(days, { refetchOnMountOrArgChange: true });

  const renderSales = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={560}
          sx={{ borderRadius: 3 }}
        />
      );

    if (!data || (isError && !isFetching))
      return (
        <LoadError
          message="Your sales didn't load"
          onRetry={refetch}
        />
      );

    const { current, previous, points, daysPerPoint } = data;
    const shownDays = points.length * daysPerPoint;
    const chart = { points, daysPerPoint, showProfit: current.profit !== null };

    return (
      <Box
        aria-busy={!currentData}
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: 3,
          opacity: currentData ? 1 : 0.5,
          transition: "opacity .2s",
        }}
      >
        <Paper
          elevation={0}
          component="section"
          aria-label="Sales"
          sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}
        >
          <Grid2
            container
            spacing={{ xs: 2, lg: 6 }}
          >
            <Grid2 size={{ xs: 12, lg: 9 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  mb: 3,
                }}
              >
                <div>
                  <Typography color="text.secondary">Sales</Typography>
                  <Typography
                    sx={{
                      fontSize: { xs: "2.5rem", sm: "3.25rem" },
                      fontWeight: 700,
                      lineHeight: 1.15,
                    }}
                  >
                    {formatMoney(current.sales)}
                  </Typography>
                  <Change
                    current={current.sales}
                    previous={previous.sales}
                    days={shownDays}
                  />
                </div>
                <Button
                  color="inherit"
                  onClick={() => setAsTable(!asTable)}
                  sx={{ flexShrink: 0 }}
                >
                  {asTable ? "Show chart" : "Show table"}
                </Button>
              </Box>
              {asTable ? <SalesTable {...chart} /> : <SalesChart {...chart} />}
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 2 }}
              >
                Paid orders only, after discounts and without delivery fees.
              </Typography>
            </Grid2>
            <Grid2 size={{ xs: 12, lg: 3 }}>
              <KeyNumbers
                current={current}
                previous={previous}
                days={shownDays}
              />
            </Grid2>
          </Grid2>
        </Paper>
        <BestSellers
          byMoney={data.bestByMoney}
          byQuantity={data.bestByQuantity}
        />
      </Box>
    );
  };

  return (
    <>
      <Typography
        variant="h2"
        component="h1"
        sx={{ mb: 3 }}
      >
        Dashboard
      </Typography>
      <Box
        sx={{
          display: "grid",
          // Lets long product names shorten instead of widening the page
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: 3,
        }}
      >
        <NeedsAttention />
        <ChoiceChips
          label="Period"
          value={String(days)}
          options={periods}
          onChange={(value) => setFilters({ days: value })}
        />
        {renderSales()}
      </Box>
    </>
  );
}
