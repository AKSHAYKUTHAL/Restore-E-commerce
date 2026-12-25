import { Box, Typography } from "@mui/material";
import type { SalesSummary } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import Change from "./Change";

type Props = {
  current: SalesSummary;
  previous: SalesSummary;
  days: number;
};

const countOrders = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"}`;

// Whole orders and returned items
const countRefunds = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "refund" : "refunds"}`;

/** Money that customers got back, or didn't have to pay. */
export default function MoneyBack({ current, previous, days }: Props) {
  const withoutDiscounts = current.sales + current.discounts;
  const discountShare =
    withoutDiscounts === 0
      ? 0
      : Math.round((current.discounts / withoutDiscounts) * 100);

  const items = [
    {
      label: "Refunds",
      amount: current.refunds,
      before: previous.refunds,
      text:
        current.refundedOrders === 0
          ? "Nothing was refunded."
          : `${countRefunds(current.refundedOrders)}. Refunded orders aren't counted in sales, returned items are.`,
    },
    {
      label: "Discounts",
      amount: current.discounts,
      before: previous.discounts,
      text:
        current.discountedOrders === 0
          ? "No vouchers were used."
          : `${countOrders(current.discountedOrders)} with a voucher, ${discountShare}% off your total sales.`,
    },
  ];

  return (
    <Panel title="Refunds and discounts">
      <Box
        component="dl"
        sx={{ m: 0, display: "grid", gap: 2.5 }}
      >
        {items.map(({ label, amount, before, text }) => (
          <div key={label}>
            <Typography
              component="dt"
              color="text.secondary"
            >
              {label}
            </Typography>
            <Box
              component="dd"
              sx={{ m: 0 }}
            >
              <Typography sx={{ fontSize: "1.6rem", fontWeight: 700 }}>
                {formatMoney(amount)}
              </Typography>
              <Typography variant="body2">{text}</Typography>
              {(amount > 0 || before > 0) && (
                <Change
                  current={amount}
                  previous={before}
                  days={days}
                  moreIsWorse
                />
              )}
            </Box>
          </div>
        ))}
      </Box>
    </Panel>
  );
}
