import { Typography } from "@mui/material";
import { formatMoney } from "../../../lib/salesFormat";

type Props = {
  // As typed, in dollars
  price: string;
  cost: string;
};

export default function ProfitHint({ price, cost }: Props) {
  const priceInCents = Math.round(Number(price) * 100);
  const costInCents = Math.round(Number(cost) * 100);

  if (!cost.trim() || !(costInCents >= 0) || !(priceInCents > 0))
    return (
      <Typography
        variant="body2"
        color="text.secondary"
      >
        The cost price is what you pay for it. Shoppers never see it.
      </Typography>
    );

  const profit = priceInCents - costInCents;

  if (profit < 0)
    return (
      <Typography
        variant="body2"
        color="error"
        sx={{ fontWeight: 700 }}
      >
        You lose {formatMoney(-profit)} on each sale.
      </Typography>
    );

  return (
    <Typography
      variant="body2"
      color="text.secondary"
    >
      You make {formatMoney(profit)} on each sale,{" "}
      {Math.round((profit / priceInCents) * 100)}% of the price.
    </Typography>
  );
}
