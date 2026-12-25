import { Box, Rating, Typography } from "@mui/material";

type Props = {
  // From 1 to 5
  rating: number;
  // Without it, only the stars
  count?: number;
  size?: "small" | "medium" | "large";
};

/** Stars that can be read, with how many reviews they come from. */
export default function StarRating({ rating, count, size = "small" }: Props) {
  const rounded = Math.round(rating * 10) / 10;
  const label =
    count === undefined
      ? `${rounded} out of 5 stars`
      : `${rounded} out of 5 stars, from ${count} ${count === 1 ? "review" : "reviews"}`;

  return (
    <Box
      role="img"
      aria-label={label}
      title={label}
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
    >
      <Rating
        value={rating}
        precision={0.5}
        size={size}
        readOnly
        // The label above says it once
        aria-hidden
      />
      {count !== undefined && (
        <Typography
          component="span"
          variant="body2"
          color="text.secondary"
          aria-hidden
        >
          {rounded.toFixed(1)} ({count})
        </Typography>
      )}
    </Box>
  );
}
