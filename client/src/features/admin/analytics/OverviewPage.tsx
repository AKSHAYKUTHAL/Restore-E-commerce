import { Box, Button, Typography } from "@mui/material";
import { useState } from "react";
import type { Analytics } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import { useFetchAnalyticsQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";
import AnalyticsView from "./AnalyticsView";
import BestSellers from "./BestSellers";
import Change from "./Change";
import KeyNumbers from "./KeyNumbers";
import MoneyBack from "./MoneyBack";
import NeedsAttention from "./NeedsAttention";
import PeriodPicker from "./PeriodPicker";
import SalesChart from "./SalesChart";
import SalesTable from "./SalesTable";
import { countDays, formatPeriod, usePeriod } from "./usePeriod";

export default function OverviewPage() {
  const { period } = usePeriod();
  const [asTable, setAsTable] = useState(false);
  const query = useFetchAnalyticsQuery(period, {
    refetchOnMountOrArgChange: true,
  });

  const renderSales = (data: Analytics, days: number) => {
    const { current, previous, points, daysPerPoint } = data;
    const showProfit = current.profit !== null;

    return (
      <Panel
        title="Sales"
        description="Paid orders only, after discounts and without delivery fees."
        action={
          <Button
            color="inherit"
            onClick={() => setAsTable(!asTable)}
            sx={{ ml: { xs: -2.75, sm: 0 }, mr: { sm: -2.75 } }}
          >
            {asTable ? "Show chart" : "Show table"}
          </Button>
        }
      >
        <Typography
          sx={{
            fontSize: { xs: "2.6rem", sm: "3.4rem" },
            fontWeight: 800,
            fontStretch: "115%",
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
          }}
        >
          {formatMoney(current.sales)}
        </Typography>
        <Change
          current={current.sales}
          previous={previous.sales}
          days={days}
        />
        <Box sx={{ my: 3 }}>
          {asTable ? (
            <SalesTable
              points={points}
              daysPerPoint={daysPerPoint}
              showProfit={showProfit}
            />
          ) : (
            <SalesChart
              points={points}
              showProfit={showProfit}
            />
          )}
        </Box>
        <KeyNumbers
          current={current}
          previous={previous}
          days={days}
        />
      </Panel>
    );
  };

  return (
    <>
      <PageHeader
        title="Overview"
        description={formatPeriod(period)}
      >
        <PeriodPicker />
      </PageHeader>
      <Box
        sx={{ display: "grid", gap: 3, gridTemplateColumns: "minmax(0, 1fr)" }}
      >
        <NeedsAttention />
        <AnalyticsView
          query={query}
          errorMessage="Your sales didn't load"
        >
          {(data) => {
            // Of the numbers on screen, which can still be the previous period
            const days = countDays({
              from: data.points[0].date,
              to: data.points[data.points.length - 1].end,
            });
            return (
              <>
                {renderSales(data, days)}
                <Box
                  sx={{
                    display: "grid",
                    gap: 3,
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr)",
                      md: "minmax(0, 2fr) minmax(0, 1fr)",
                    },
                  }}
                >
                  <BestSellers
                    byMoney={data.bestByMoney}
                    byQuantity={data.bestByQuantity}
                  />
                  <MoneyBack
                    current={data.current}
                    previous={data.previous}
                    days={days}
                  />
                </Box>
              </>
            );
          }}
        </AnalyticsView>
      </Box>
    </>
  );
}
