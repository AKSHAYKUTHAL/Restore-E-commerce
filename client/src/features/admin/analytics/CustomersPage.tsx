import { Box } from "@mui/material";
import { useFetchCustomerAnalyticsQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";
import AnalyticsView from "./AnalyticsView";
import CustomerMix from "./CustomerMix";
import PeriodPicker from "./PeriodPicker";
import TopCustomers from "./TopCustomers";
import UnfinishedPanel from "./UnfinishedPanel";
import { countDays, formatPeriod, usePeriod } from "./usePeriod";

export default function CustomersPage() {
  const { period } = usePeriod();
  const query = useFetchCustomerAnalyticsQuery(period, {
    refetchOnMountOrArgChange: true,
  });
  const days = countDays(period);

  return (
    <>
      <PageHeader
        title="Customers"
        description={formatPeriod(period)}
      >
        <PeriodPicker />
      </PageHeader>
      <AnalyticsView
        query={query}
        errorMessage="Your customers didn't load"
      >
        {(data) => (
          <>
            <Box
              sx={{
                display: "grid",
                gap: 3,
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  md: "minmax(0, 3fr) minmax(0, 2fr)",
                },
              }}
            >
              <CustomerMix
                current={data.current}
                previous={data.previous}
                days={days}
              />
              <UnfinishedPanel
                current={data.unfinished}
                previous={data.previousUnfinished}
                days={days}
              />
            </Box>
            <TopCustomers customers={data.topCustomers} />
          </>
        )}
      </AnalyticsView>
    </>
  );
}
