import { Box, Button, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import LoadError from "../../app/shared/components/LoadError";
import { useFetchOrdersQuery } from "./orderApi";
import OrderCard from "./OrderCard";

export default function OrdersPage() {
  // Payments are confirmed in the background, so always ask for the latest status
  const {
    data: orders,
    isLoading,
    refetch,
  } = useFetchOrdersQuery(undefined, { refetchOnMountOrArgChange: true });

  const renderOrders = () => {
    if (isLoading)
      return Array.from({ length: 3 }, (_, i) => (
        <Skeleton
          key={i}
          variant="rounded"
          height={108}
          sx={{ borderRadius: 3 }}
        />
      ));

    if (!orders)
      return (
        <LoadError
          message="Your orders didn't load"
          onRetry={refetch}
        />
      );

    if (orders.length === 0)
      return (
        <Box>
          <Typography color="text.secondary">
            No orders yet. They'll show up here once you place one.
          </Typography>
          <Button
            component={Link}
            to="/catalog"
            variant="contained"
            size="large"
            sx={{ mt: 3 }}
          >
            Shop the gear
          </Button>
        </Box>
      );

    return orders.map((order) => (
      <OrderCard
        key={order.id}
        order={order}
      />
    ));
  };

  return (
    <>
      <Typography
        variant="h2"
        component="h1"
        sx={{ mb: { xs: 3, md: 5 } }}
      >
        My orders
      </Typography>
      <Box
        sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 960 }}
      >
        {renderOrders()}
      </Box>
    </>
  );
}
