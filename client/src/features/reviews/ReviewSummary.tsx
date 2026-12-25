import { Box, ButtonBase, Typography } from "@mui/material";
import type { ReviewSummary as Summary } from "../../app/models/review";
import StarRating from "../../app/shared/components/StarRating";

type Props = {
  summary: Summary;
  // The star filter in use, if any
  stars: number | null;
  onStars: (stars: number | null) => void;
};

/** The average, and a bar for each number of stars. A bar shows only those reviews. */
export default function ReviewSummary({ summary, stars, onStars }: Props) {
  const most = Math.max(...summary.counts, 1);

  return (
    <div>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
        <Typography
          component="span"
          sx={{ fontSize: "3rem", fontWeight: 800, lineHeight: 1 }}
        >
          {summary.average?.toFixed(1)}
        </Typography>
        <Typography
          component="span"
          color="text.secondary"
        >
          out of 5
        </Typography>
      </Box>
      <Box sx={{ mt: 1 }}>
        <StarRating
          rating={summary.average ?? 0}
          size="medium"
        />
      </Box>
      <Typography
        color="text.secondary"
        sx={{ mt: 0.5 }}
      >
        From {summary.count} {summary.count === 1 ? "review" : "reviews"}
      </Typography>

      <Box
        component="ul"
        aria-label="Reviews by stars"
        sx={{
          listStyle: "none",
          p: 0,
          m: 0,
          mt: 2.5,
          display: "grid",
          gap: 0.5,
        }}
      >
        {[5, 4, 3, 2, 1].map((n) => {
          const count = summary.counts[n - 1];
          const isChosen = stars === n;
          const label = `${n} ${n === 1 ? "star" : "stars"}: ${count} ${count === 1 ? "review" : "reviews"}`;
          return (
            <li key={n}>
              <ButtonBase
                disabled={count === 0}
                aria-pressed={isChosen}
                aria-label={`${label}. ${isChosen ? "Show all reviews" : "Show only these"}`}
                title={label}
                onClick={() => onStars(isChosen ? null : n)}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "48px 1fr 32px",
                  alignItems: "center",
                  gap: 1.25,
                  width: "100%",
                  px: 1,
                  py: 0.5,
                  borderRadius: 1.5,
                  font: "inherit",
                  color: "text.primary",
                  bgcolor: isChosen ? "action.selected" : undefined,
                  "&:hover": { bgcolor: "action.hover" },
                  "&.Mui-disabled": { opacity: 0.55 },
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ textAlign: "left", fontWeight: 600 }}
                >
                  {n} {n === 1 ? "star" : "stars"}
                </Typography>
                {/* The track, and the share of the most common rating */}
                <Box
                  sx={{
                    height: 8,
                    borderRadius: 4,
                    bgcolor: "action.hover",
                    overflow: "hidden",
                  }}
                >
                  <Box
                    sx={{
                      width: `${(count / most) * 100}%`,
                      height: "100%",
                      borderRadius: 4,
                      bgcolor: "primary.main",
                    }}
                  />
                </Box>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ textAlign: "right" }}
                >
                  {count}
                </Typography>
              </ButtonBase>
            </li>
          );
        })}
      </Box>
    </div>
  );
}
