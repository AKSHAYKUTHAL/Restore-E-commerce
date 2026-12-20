import { Box, Link as MuiLink, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { SalesSummary } from "../../../app/models/admin";
import { formatMoney } from "../../../lib/salesFormat";
import Change from "./Change";

type Props = {
  current: SalesSummary;
  previous: SalesSummary;
  days: number;
};

type KeyNumberProps = {
  label: string;
  value: string;
  children?: ReactNode;
};

function KeyNumber({ label, value, children }: KeyNumberProps) {
  return (
    <Box sx={{ pt: 2, borderTop: 1, borderColor: "divider" }}>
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
          {value}
        </Typography>
        {children}
      </Box>
    </Box>
  );
}

const getAverage = ({ sales, orders }: SalesSummary) =>
  orders === 0 ? null : Math.round(sales / orders);

export default function KeyNumbers({ current, previous, days }: Props) {
  const { profit, salesWithCost, itemsSold, itemsWithoutCost } = current;
  const average = getAverage(current);

  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "1fr 1fr",
          md: "repeat(4, minmax(0, 1fr))",
        },
        gap: 2.5,
      }}
    >
      <KeyNumber
        label="Profit"
        value={profit === null ? "Not known" : formatMoney(profit)}
      >
        {profit !== null && (
          <Change
            current={profit}
            previous={previous.profit}
            days={days}
          />
        )}
        {profit !== null && salesWithCost > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {Math.round((profit / salesWithCost) * 100)}% of sales
          </Typography>
        )}
        {itemsWithoutCost > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {itemsWithoutCost} of {itemsSold} items sold have no cost price.{" "}
            <MuiLink
              component={Link}
              to="/admin/products?view=NoCost"
            >
              Add it
            </MuiLink>
          </Typography>
        )}
      </KeyNumber>
      <KeyNumber
        label="Paid orders"
        value={current.orders.toLocaleString("en-US")}
      >
        <Change
          current={current.orders}
          previous={previous.orders}
          days={days}
        />
      </KeyNumber>
      <KeyNumber
        label="Average order"
        value={average === null ? "None yet" : formatMoney(average)}
      >
        {average !== null && (
          <Change
            current={average}
            previous={getAverage(previous)}
            days={days}
          />
        )}
      </KeyNumber>
      <KeyNumber
        label="Items sold"
        value={itemsSold.toLocaleString("en-US")}
      >
        <Change
          current={itemsSold}
          previous={previous.itemsSold}
          days={days}
        />
      </KeyNumber>
    </Box>
  );
}
