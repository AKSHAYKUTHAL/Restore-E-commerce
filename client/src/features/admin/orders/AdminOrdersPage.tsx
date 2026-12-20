import {
  Box,
  Button,
  Paper,
  Skeleton,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import AppPagination from "../../../app/shared/components/AppPagination";
import LoadError from "../../../app/shared/components/LoadError";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { getOrderStatus, orderStatuses } from "../../../lib/orderStatus";
import { useFetchAdminOrdersQuery } from "../adminApi";
import ListToolbar from "../components/ListToolbar";
import PageHeader from "../components/PageHeader";
import ViewTabs from "../components/ViewTabs";
import OrderCards from "./OrderCards";
import OrderTable from "./OrderTable";

const PAGE_SIZE = 15;

const defaults = { search: "", status: "", days: "" };

const PROBLEMS = "Problems";
const problems = ["Pending", "PaymentFailed", "PaymentMismatch"];
// The other ones have their own tab
const statusFilters = [...problems, "Refunded"];

const statusOptions = [
  { value: "", label: "Any status" },
  ...statusFilters.map((status) => ({
    value: status,
    label: getOrderStatus(status).label,
  })),
];

const isKnownStatus = (status: string) =>
  status === PROBLEMS || orderStatuses.includes(status);

const dayOptions = [
  { value: "", label: "Any time" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

// Anything else in the page address counts as no filter
const known = (options: { value: string }[], value: string) =>
  options.some((x) => x.value === value) ? value : "";

export default function AdminOrdersPage() {
  const { filters, pageNumber, setFilters, setPageNumber, reset } =
    useUrlFilters(defaults);
  const status = isKnownStatus(filters.status) ? filters.status : "";
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
  const days = known(dayOptions, filters.days);

  // Payments are confirmed in the background, so always ask for the latest status
  const { data, currentData, isLoading, isFetching, isError, refetch } =
    useFetchAdminOrdersQuery(
      {
        searchTerm: filters.search,
        status: status === PROBLEMS ? "" : status,
        problems: status === PROBLEMS,
        days,
        pageNumber,
        pageSize: PAGE_SIZE,
      },
      { refetchOnMountOrArgChange: true },
    );

  // A filter for one kind of problem stays on the tab of all problems
  const tab = problems.includes(status)
    ? PROBLEMS
    : status === "Refunded"
      ? ""
      : status;
  const counts = data?.counts;

  const renderOrders = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={620}
          sx={{ borderRadius: 3 }}
        />
      );

    if (!data || (isError && !isFetching))
      return (
        <Box sx={{ px: 3, pb: 4 }}>
          <LoadError
            message="The orders didn't load"
            onRetry={refetch}
          />
        </Box>
      );

    if (data.items.length === 0)
      return (
        <Box sx={{ px: 3, pt: 1, pb: 4 }}>
          <Typography variant="h5">No orders here</Typography>
          <Button
            variant="outlined"
            color="inherit"
            onClick={reset}
            sx={{ mt: 2 }}
          >
            Show all orders
          </Button>
        </Box>
      );

    return (
      <Box
        aria-busy={!currentData}
        sx={{ opacity: currentData ? 1 : 0.5, transition: "opacity .2s" }}
      >
        {isPhone ? (
          <OrderCards orders={data.items} />
        ) : (
          <OrderTable orders={data.items} />
        )}
        <Box sx={{ display: "flow-root", px: { xs: 2, sm: 3 } }}>
          <AppPagination
            metadata={data.pagination}
            onPageChange={setPageNumber}
          />
        </Box>
      </Box>
    );
  };

  return (
    <>
      <PageHeader title="Orders" />
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, overflow: "clip" }}
      >
        <ViewTabs
          label="Orders by status"
          value={tab}
          options={[
            { value: "", label: "All", count: counts?.all },
            {
              value: "PaymentReceived",
              label: "To ship",
              count: counts?.toShip,
            },
            { value: "Shipped", label: "Shipped", count: counts?.shipped },
            {
              value: "Delivered",
              label: "Delivered",
              count: counts?.delivered,
            },
            { value: PROBLEMS, label: "Problems", count: counts?.problems },
          ]}
          onChange={(value) => setFilters({ status: value })}
        />
        <ListToolbar
          searchLabel="Search by order number, name or email"
          search={filters.search}
          onSearch={(search) => setFilters({ search })}
          filters={[
            {
              key: "status",
              label: "Status",
              value: statusFilters.includes(status) ? status : "",
              options: statusOptions,
            },
            { key: "days", label: "Placed", value: days, options: dayOptions },
          ]}
          onFilter={setFilters}
        />
        {renderOrders()}
      </Paper>
    </>
  );
}
