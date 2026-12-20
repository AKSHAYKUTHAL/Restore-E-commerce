import { ArrowBack } from "@mui/icons-material";
import { Alert, Button, Grid2, Skeleton, Typography } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import LoadError from "../../../app/shared/components/LoadError";
import { getOrderStatus } from "../../../lib/orderStatus";
import OrderFacts from "../../orders/OrderFacts";
import OrderItems from "../../orders/OrderItems";
import OrderProgress from "../../orders/OrderProgress";
import OrderStatusChip from "../../orders/OrderStatusChip";
import { useFetchAdminOrderQuery } from "../adminApi";
import OrderActions from "./OrderActions";

export default function AdminOrderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    currentData: data,
    isFetching,
    refetch,
  } = useFetchAdminOrderQuery(Number(id), { refetchOnMountOrArgChange: true });

  if (!data && isFetching)
    return (
      <Skeleton
        variant="rounded"
        height={420}
        sx={{ borderRadius: 3 }}
      />
    );

  if (!data)
    return (
      <LoadError
        message="This order didn't load"
        onRetry={refetch}
      />
    );

  const { order, paymentIntentId, stockReturned } = data;
  const { color, adminNote } = getOrderStatus(order.orderStatus);

  // Back to the list as it was filtered, unless this page was opened directly
  const goBack = () =>
    window.history.state?.idx > 0 ? navigate(-1) : navigate("/admin/orders");

  return (
    <>
      <Button
        color="inherit"
        startIcon={<ArrowBack />}
        onClick={goBack}
        sx={{ ml: -2.5, mb: 2 }}
      >
        Back
      </Button>
      <Grid2
        container
        spacing={{ xs: 2, md: 8 }}
      >
        <Grid2 size={{ xs: 12, md: 6 }}>
          <Typography
            variant="h3"
            component="h1"
            sx={{ mb: 2 }}
          >
            Order #{order.id}
          </Typography>
          <OrderStatusChip status={order.orderStatus} />
          {adminNote && (
            <Alert
              severity={color}
              sx={{ mt: 3 }}
            >
              {adminNote}
            </Alert>
          )}
          {order.orderStatus === "Refunded" && (
            <Alert
              severity={stockReturned ? "info" : "warning"}
              sx={{ mt: 3 }}
            >
              {stockReturned
                ? "The customer got their money back, and the items are back in stock."
                : "The customer got their money back. The items are not back in stock yet."}
            </Alert>
          )}
          <OrderProgress order={order} />
          <OrderActions
            // Another order starts without an open dialog
            key={order.id}
            data={data}
          />
          <OrderFacts
            order={order}
            extra={[
              { label: "Customer", value: order.buyerEmail },
              { label: "Stripe payment", value: paymentIntentId },
            ]}
          />
        </Grid2>
        <Grid2 size={{ xs: 12, md: 6 }}>
          <OrderItems
            order={order}
            title="Items"
          />
        </Grid2>
      </Grid2>
    </>
  );
}
