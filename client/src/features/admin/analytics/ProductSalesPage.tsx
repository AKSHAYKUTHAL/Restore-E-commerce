import { Box } from "@mui/material";
import { useFetchProductAnalyticsQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";
import AnalyticsView from "./AnalyticsView";
import GroupSalesPanel from "./GroupSalesPanel";
import PeriodPicker from "./PeriodPicker";
import SoldProductsPanel from "./SoldProductsPanel";
import StockForecastPanel from "./StockForecastPanel";
import UnsoldPanel from "./UnsoldPanel";
import { formatPeriod, usePeriod } from "./usePeriod";

export default function ProductSalesPage() {
  const { period } = usePeriod();
  const query = useFetchProductAnalyticsQuery(period, {
    refetchOnMountOrArgChange: true,
  });

  return (
    <>
      <PageHeader
        title="Product sales"
        description={formatPeriod(period)}
      >
        <PeriodPicker />
      </PageHeader>
      <AnalyticsView
        query={query}
        errorMessage="Your product sales didn't load"
      >
        {(data) => (
          <>
            <Box
              sx={{
                display: "grid",
                gap: 3,
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  md: "repeat(2, minmax(0, 1fr))",
                },
              }}
            >
              <GroupSalesPanel
                types={data.types}
                brands={data.brands}
              />
              <StockForecastPanel
                forecasts={data.forecasts}
                days={data.forecastDays}
                withoutForecast={data.withoutForecast}
              />
            </Box>
            <SoldProductsPanel
              products={data.products}
              period={period}
            />
            <UnsoldPanel products={data.unsold} />
          </>
        )}
      </AnalyticsView>
    </>
  );
}
