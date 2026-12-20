import { Button, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import type { UnfinishedSummary } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import Change from "./Change";

type Props = {
  current: UnfinishedSummary;
  previous: UnfinishedSummary;
  days: number;
};

export default function UnfinishedPanel({ current, previous, days }: Props) {
  const { orders, value, paidLater, allOrders } = current;

  const renderNumbers = () => (
    <>
      <Typography sx={{ fontSize: "2.2rem", fontWeight: 700 }}>
        {formatMoney(value)}
      </Typography>
      <Change
        current={value}
        previous={previous.value}
        days={days}
        moreIsWorse
      />
      <Typography sx={{ mt: 2 }}>
        {orders} of {allOrders} {allOrders === 1 ? "order" : "orders"}, or{" "}
        {Math.round((orders / allOrders) * 100)}%
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
      >
        {paidLater === 0
          ? "None of these customers paid for another order later."
          : `For ${paidLater} of them, the customer paid for another order later.`}
      </Typography>
      <Button
        component={Link}
        to="/admin/orders?status=PaymentFailed"
        color="inherit"
        variant="outlined"
        sx={{ mt: 2 }}
      >
        See all unpaid orders
      </Button>
    </>
  );

  return (
    <Panel
      title="Unfinished payments"
      description="Orders that were placed but never paid."
    >
      {orders > 0 ? (
        renderNumbers()
      ) : (
        <Typography color="text.secondary">
          {allOrders === 0
            ? "No orders were placed in this period."
            : "Every order in this period was paid."}
        </Typography>
      )}
    </Panel>
  );
}
