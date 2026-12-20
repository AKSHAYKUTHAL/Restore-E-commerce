import { Typography } from "@mui/material";
import { formatMoney } from "../../../lib/salesFormat";

type Props = {
  // As typed, in dollars
  price: string;
  salePrice: string;
  cost: string;
};

const toCents = (text: string) => Math.round(Number(text) * 100);

/** What each sale earns, at the normal price and at the sale price. */
export default function ProfitHint({ price, salePrice, cost }: Props) {
  const costInCents = toCents(cost);
  const prices = [
    { cents: toCents(price), when: "on each sale" },
    { cents: toCents(salePrice), when: "at the sale price" },
  ].filter((x) => x.cents > 0);

  if (!cost.trim() || !(costInCents >= 0) || prices.length === 0)
    return (
      <Typography
        variant="body2"
        color="text.secondary"
      >
        The cost price is what you pay for it. Shoppers never see it.
      </Typography>
    );

  return prices.map(({ cents, when }) => {
    const profit = cents - costInCents;

    return profit < 0 ? (
      <Typography
        key={when}
        variant="body2"
        color="error"
        sx={{ fontWeight: 700 }}
      >
        You lose {formatMoney(-profit)} {when}.
      </Typography>
    ) : (
      <Typography
        key={when}
        variant="body2"
        color="text.secondary"
      >
        You make {formatMoney(profit)} {when}, {Math.round((profit / cents) * 100)}
        % of the price.
      </Typography>
    );
  });
}
