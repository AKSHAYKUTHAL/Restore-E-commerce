import { ArrowDownward, ArrowUpward } from "@mui/icons-material";
import { Typography } from "@mui/material";

type Props = {
  current: number;
  previous: number | null;
  days: number;
};

/** How a number compares with the same number of days before. */
export default function Change({ current, previous, days }: Props) {
  const before = days > 92 ? "year before" : `${days} days before`;

  // A percentage only makes sense when there was something to grow from
  if (previous === null || previous <= 0)
    return (
      <Typography
        variant="body2"
        color="text.secondary"
      >
        Nothing in the {before}
      </Typography>
    );

  const change = Math.round(((current - previous) / previous) * 100);

  if (change === 0)
    return (
      <Typography
        variant="body2"
        color="text.secondary"
      >
        Same as the {before}
      </Typography>
    );

  const isUp = change > 0;
  const Arrow = isUp ? ArrowUpward : ArrowDownward;

  return (
    <Typography
      variant="body2"
      color="text.secondary"
    >
      <Typography
        component="span"
        variant="body2"
        color={isUp ? "success" : "error"}
        sx={{ fontWeight: 700 }}
      >
        <Arrow sx={{ fontSize: 15, verticalAlign: "-2px", mr: 0.25 }} />
        {Math.abs(change).toLocaleString("en-US")}%
      </Typography>{" "}
      {isUp ? "above" : "below"} the {before}
    </Typography>
  );
}
