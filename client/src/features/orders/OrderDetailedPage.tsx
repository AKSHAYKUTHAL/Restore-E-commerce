import { ArrowBack } from "@mui/icons-material";
import { Alert, Button, Grid2, Skeleton, Typography } from "@mui/material";
import { Link, useParams } from "react-router-dom";
import LoadError from "../../app/shared/components/LoadError";
import { getOrderStatus } from "../../lib/orderStatus";
import { useFetchOrderDetailedQuery } from "./orderApi";
import OrderFacts from "./OrderFacts";
import OrderItems from "./OrderItems";
import OrderProgress from "./OrderProgress";
import OrderStatusChip from "./OrderStatusChip";
import OrderReturns from "../returns/OrderReturns";

export default function OrderDetailedPage() {
  const { id } = useParams();
  const {
    data: order,
    isLoading,
    isFetching,
    refetch,
  } = useFetchOrderDetailedQuery(Number(id), {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading)
    return (
      <Skeleton
        variant="rounded"
        height={420}
        sx={{ borderRadius: 3 }}
      />
    );

  if (!order)
    return (
      <LoadError
        message="This order didn't load"
        onRetry={refetch}
      />
    );

  const { color, explanation } = getOrderStatus(order.orderStatus);

  return (
    <>
      <Button
        component={Link}
        to="/orders"
        viewTransition
        color="inherit"
        startIcon={<ArrowBack />}
        sx={{ ml: -2.5, mb: 2 }}
      >
        My orders
      </Button>
      <Grid2
        container
        spacing={{ xs: 2, md: 8 }}
      >
        <Grid2 size={{ xs: 12, md: 6 }}>
          <Typography
            variant="h2"
            component="h1"
            sx={{ mb: 2 }}
          >
            Order #{order.id}
          </Typography>
          <OrderStatusChip status={order.orderStatus} />
          {explanation && (
            <Alert
              severity={color}
              sx={{ mt: 3 }}
              action={
                order.orderStatus === "Pending" && (
                  <Button
                    color="inherit"
                    size="small"
                    disabled={isFetching}
                    onClick={refetch}
                    sx={{ whiteSpace: "nowrap" }}
                  >
                    Check again
                  </Button>
                )
              }
            >
              {explanation}
            </Alert>
          )}
          <OrderProgress order={order} />
          <OrderFacts order={order} />
        </Grid2>
        <Grid2 size={{ xs: 12, md: 6 }}>
          <OrderItems order={order} />
          <OrderReturns order={order} />
        </Grid2>
      </Grid2>
    </>
  );
}
