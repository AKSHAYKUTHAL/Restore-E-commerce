import { Box, Button, Link as MuiLink, Skeleton, Typography } from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Analytics } from "../../../app/models/admin";
import { useFetchAnalyticsQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";
import AnalyticsView from "./AnalyticsView";
import BestSellers from "./BestSellers";
import KeyNumbers from "./KeyNumbers";
import MoneyBack from "./MoneyBack";
import NeedsAttention from "./NeedsAttention";
import PeriodPicker from "./PeriodPicker";
import SalesChart from "./SalesChart";
import SalesTable from "./SalesTable";
import { countDays, formatPeriod, usePeriod } from "./usePeriod";

// Of the numbers on screen, which can still be the previous period
const getDays = ({ points }: Analytics) =>
  countDays({ from: points[0].date, to: points[points.length - 1].end });

export default function OverviewPage() {
  const { period } = usePeriod();
  const [asTable, setAsTable] = useState(false);
  const query = useFetchAnalyticsQuery(period, {
    refetchOnMountOrArgChange: true,
  });
  const hasFailed = query.isError && !query.isFetching;

  const renderKeyNumbers = () => {
    if (query.isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={166}
          sx={{ borderRadius: 3 }}
        />
      );

    // The sales below say that they failed to load
    if (!query.data || hasFailed) return null;

    return (
      <Box
        sx={{
          opacity: query.currentData ? 1 : 0.5,
          transition: "opacity .2s",
        }}
      >
        <KeyNumbers
          data={query.data}
          days={getDays(query.data)}
        />
      </Box>
    );
  };

  const renderSales = ({ current, points, daysPerPoint }: Analytics) => {
    const showProfit = current.profit !== null;
    const { itemsSold, itemsWithoutCost } = current;

    return (
      <Panel
        title="Sales over time"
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
        {itemsWithoutCost > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 2 }}
          >
            {itemsWithoutCost} of {itemsSold} items sold have no cost price, so
            their profit isn't counted.{" "}
            <MuiLink
              component={Link}
              to="/admin/products?view=NoCost"
            >
              Add it
            </MuiLink>
          </Typography>
        )}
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
        sx={{
          display: "grid",
          gap: 2.5,
          gridTemplateColumns: "minmax(0, 1fr)",
        }}
      >
        {renderKeyNumbers()}
        <NeedsAttention />
        <AnalyticsView
          query={query}
          errorMessage="Your sales didn't load"
        >
          {(data) => (
            <>
              {renderSales(data)}
              <Box
                sx={{
                  display: "grid",
                  gap: 2.5,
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
                  days={getDays(data)}
                />
              </Box>
            </>
          )}
        </AnalyticsView>
      </Box>
    </>
  );
}
