import {
  Box,
  Button,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { Link, useNavigate } from "react-router-dom";
import AppPagination from "../../../app/shared/components/AppPagination";
import ChoiceChips from "../../../app/shared/components/ChoiceChips";
import FilterSelect from "../../../app/shared/components/FilterSelect";
import LoadError from "../../../app/shared/components/LoadError";
import SearchField from "../../../app/shared/components/SearchField";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { getOrderStatus, orderStatuses } from "../../../lib/orderStatus";
import { currencyFormat } from "../../../lib/util";
import OrderStatusChip from "../../orders/OrderStatusChip";
import { useFetchAdminOrdersQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";

const PAGE_SIZE = 15;

const defaults = { search: "", status: "", days: "" };

const statusOptions = [
  { value: "", label: "All" },
  ...orderStatuses.map((status) => ({
    value: status,
    label: getOrderStatus(status).label,
  })),
];

const dayOptions = [
  { value: "", label: "Any time" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

// Anything else in the page address counts as no filter
const known = (options: { value: string }[], value: string) =>
  options.some((x) => x.value === value) ? value : "";

// Phones show these below the order number instead
const fromTablet = { display: { xs: "none", md: "table-cell" } };

export default function AdminOrdersPage() {
  const { filters, pageNumber, setFilters, setPageNumber, reset } =
    useUrlFilters(defaults);
  const status = known(statusOptions, filters.status);
  const days = known(dayOptions, filters.days);
  const navigate = useNavigate();

  // Payments are confirmed in the background, so always ask for the latest status
  const { data, currentData, isLoading, isFetching, isError, refetch } =
    useFetchAdminOrdersQuery(
      {
        searchTerm: filters.search,
        status,
        days,
        pageNumber,
        pageSize: PAGE_SIZE,
      },
      { refetchOnMountOrArgChange: true },
    );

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
        <TableContainer>
          <Table
            sx={{
              "& td, & th": { borderColor: "divider" },
              "& tbody tr:last-child td": { border: 0 },
              "& tbody tr:hover": { bgcolor: "action.hover" },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell>Order</TableCell>
                <TableCell sx={fromTablet}>Placed</TableCell>
                <TableCell sx={fromTablet}>Customer</TableCell>
                <TableCell
                  align="right"
                  sx={fromTablet}
                >
                  Items
                </TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.items.map((order) => {
                const placed = format(order.orderDate, "d MMM yyyy, HH:mm");
                const url = `/admin/orders/${order.id}`;
                return (
                  <TableRow
                    key={order.id}
                    // The link is for keyboards, and this makes the whole row clickable
                    onClick={() => navigate(url)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>
                      <Box
                        component={Link}
                        to={url}
                        onClick={(e) => e.stopPropagation()}
                        sx={{ color: "inherit", fontWeight: 700 }}
                      >
                        #{order.id}
                      </Box>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          display: { md: "none" },
                          overflowWrap: "anywhere",
                        }}
                      >
                        {placed}
                        <br />
                        {order.buyerEmail}
                      </Typography>
                    </TableCell>
                    <TableCell sx={fromTablet}>{placed}</TableCell>
                    <TableCell sx={fromTablet}>
                      <Typography sx={{ fontWeight: 600 }}>
                        {order.shippingAddress.name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        {order.buyerEmail}
                      </Typography>
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={fromTablet}
                    >
                      {order.orderItems.reduce((sum, x) => sum + x.quantity, 0)}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700 }}
                    >
                      {currencyFormat(order.total)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusChip status={order.orderStatus} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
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
        sx={{ borderRadius: 3 }}
      >
        <Box sx={{ display: "grid", gap: 2.5, p: { xs: 2, sm: 3 } }}>
        <ChoiceChips
          label="Status"
          value={status}
          options={statusOptions}
          onChange={(value) => setFilters({ status: value })}
        />
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
          <Box sx={{ flex: "1 1 260px" }}>
            <SearchField
              label="Search by order number, name or email"
              value={filters.search}
              onSearch={(search) => setFilters({ search })}
            />
          </Box>
          <FilterSelect
            label="Placed"
            value={days}
            options={dayOptions}
            onChange={(value) => setFilters({ days: value })}
          />
        </Box>
      </Box>
        {renderOrders()}
      </Paper>
    </>
  );
}
