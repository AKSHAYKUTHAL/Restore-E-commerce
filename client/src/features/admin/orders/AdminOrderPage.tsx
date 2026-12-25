import { ArrowBack } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Link as MuiLink,
  Skeleton,
  Typography,
} from "@mui/material";
import { Link, useNavigate, useParams } from "react-router-dom";
import LoadError from "../../../app/shared/components/LoadError";
import { getOrderStatus } from "../../../lib/orderStatus";
import {
  currencyFormat,
  formatAddressString,
  formatPaymentString,
} from "../../../lib/util";
import OrderItems from "../../orders/OrderItems";
import OrderStatusChip from "../../orders/OrderStatusChip";
import { useFetchAdminOrderQuery } from "../adminApi";
import { findOrders } from "../analytics/listStyles";
import Panel from "../components/Panel";
import EmailTimeline from "../emails/EmailTimeline";
import { findEmails } from "../emails/emailText";
import OrderActions from "./OrderActions";
import OrderTimeline from "./OrderTimeline";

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

  const { order, paymentIntentId, stockReturned, returnedAmount, returns } =
    data;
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
        sx={{ ml: -2.5, mb: 1 }}
      >
        Back
      </Button>
      <Box
        component="header"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 2,
          rowGap: 1.5,
          mb: 2.5,
        }}
      >
        <Typography
          variant="h4"
          component="h1"
        >
          Order #{order.id}
        </Typography>
        <Box sx={{ flexGrow: 1 }}>
          <OrderStatusChip status={order.orderStatus} />
        </Box>
        <OrderActions
          // Another order starts without an open dialog
          key={order.id}
          data={data}
        />
      </Box>

      {adminNote && (
        <Alert
          severity={color}
          sx={{ mb: 2.5, borderRadius: 3 }}
        >
          {adminNote}
        </Alert>
      )}
      {order.orderStatus === "Refunded" && (
        <Alert
          severity={stockReturned ? "info" : "warning"}
          sx={{ mb: 2.5, borderRadius: 3 }}
        >
          {stockReturned
            ? "The customer got their money back, and the items are back in stock."
            : "The customer got their money back. The items are not back in stock yet."}
        </Alert>
      )}

      {returns > 0 && (
        <Alert
          severity="info"
          sx={{ mb: 2.5, borderRadius: 3 }}
          action={
            <Button
              component={Link}
              to={`/admin/returns?search=${order.id}`}
              color="inherit"
              size="small"
              sx={{ whiteSpace: "nowrap" }}
            >
              Open {returns === 1 ? "return" : "returns"}
            </Button>
          }
        >
          The customer asked to return items
          {returns > 1 && ` ${returns} times`}.
          {returnedAmount > 0 &&
            ` ${currencyFormat(returnedAmount)} was refunded for them.`}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gap: 2.5,
          alignItems: "start",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "minmax(0, 1.7fr) minmax(0, 1fr)",
          },
        }}
      >
        <Box sx={{ display: "grid", gap: 2.5 }}>
          <OrderItems
            order={order}
            title="Items"
          />
          <Panel title="Progress">
            <OrderTimeline order={order} />
          </Panel>
        </Box>
        <Box sx={{ display: "grid", gap: 2.5 }}>
          <Panel title="Customer">
            <Typography sx={{ fontWeight: 700 }}>
              {order.shippingAddress.name}
            </Typography>
            <Typography sx={{ overflowWrap: "anywhere" }}>
              {order.buyerEmail}
            </Typography>
            <Box
              sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, mt: 1 }}
            >
              <MuiLink
                component={Link}
                to={findOrders(order.buyerEmail)}
                variant="body2"
              >
                See all their orders
              </MuiLink>
              <MuiLink
                component={Link}
                to={findEmails("Customer", order.buyerEmail)}
                variant="body2"
              >
                See their emails
              </MuiLink>
            </Box>
          </Panel>
          <Panel
            title="Emails"
            action={
              <MuiLink
                component={Link}
                to={findEmails("Order", String(order.id))}
                variant="body2"
              >
                Read them
              </MuiLink>
            }
          >
            <EmailTimeline
              by="Order"
              groupKey={String(order.id)}
              isCompact
            />
          </Panel>
          <Panel title="Delivery address">
            <Typography sx={{ overflowWrap: "anywhere" }}>
              {formatAddressString(order.shippingAddress)}
            </Typography>
          </Panel>
          <Panel title="Payment">
            <Typography>{formatPaymentString(order.paymentSummary)}</Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5, overflowWrap: "anywhere" }}
            >
              Stripe payment {paymentIntentId}
            </Typography>
          </Panel>
        </Box>
      </Box>
    </>
  );
}
