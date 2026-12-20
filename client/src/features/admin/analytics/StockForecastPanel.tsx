import { Box, Typography } from "@mui/material";
import { useState } from "react";
import type { StockForecast } from "../../../app/models/admin";
import Panel from "../components/Panel";
import ProductLine from "./ProductLine";
import ShowMore from "./ShowMore";

type Props = {
  forecasts: StockForecast[];
  days: number;
  // In stock, but with too few sales to tell
  withoutForecast: number;
};

const SHORT_LIST = 6;

function describeDays({ daysLeft, quantityInStock }: StockForecast) {
  if (quantityInStock <= 0) return { text: "Sold out", color: "error.main" };
  if (daysLeft === 0) return { text: "Under a day", color: "error.main" };
  if (daysLeft > 365) return { text: "Over a year", color: "success.main" };

  const text = `${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
  if (daysLeft <= 7) return { text, color: "error.main" };
  return { text, color: daysLeft <= 30 ? "warning.main" : "success.main" };
}

export default function StockForecastPanel({
  forecasts,
  days,
  withoutForecast,
}: Props) {
  const [showAll, setShowAll] = useState(false);

  return (
    <Panel
      title="Days of stock left"
      description={`If products keep selling as they did in the last ${days} days.`}
    >
      {forecasts.length === 0 && (
        <Typography color="text.secondary">
          There are not enough sales yet to tell.
        </Typography>
      )}
      <Box
        component="ol"
        sx={{ listStyle: "none", p: 0, m: 0 }}
      >
        {(showAll ? forecasts : forecasts.slice(0, SHORT_LIST)).map((item) => {
          const { text, color } = describeDays(item);
          return (
            <ProductLine
              key={item.productId}
              name={item.name}
              photo={item.pictureUrl}
              note={`${Math.max(item.quantityInStock, 0)} in stock, ${item.recentlySold} sold`}
            >
              <Typography sx={{ color, fontWeight: 700, whiteSpace: "nowrap" }}>
                {text}
              </Typography>
            </ProductLine>
          );
        })}
      </Box>
      {forecasts.length > 0 && withoutForecast > 0 && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1 }}
        >
          {withoutForecast}{" "}
          {withoutForecast === 1 ? "other product has" : "other products have"}{" "}
          too few sales to tell.
        </Typography>
      )}
      {forecasts.length > SHORT_LIST && (
        <ShowMore
          total={forecasts.length}
          isOpen={showAll}
          onToggle={() => setShowAll(!showAll)}
        />
      )}
    </Panel>
  );
}
