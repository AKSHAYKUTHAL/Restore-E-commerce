import { Storefront, Verified } from "@mui/icons-material";
import { Alert, Box, Typography } from "@mui/material";
import type { ReactNode } from "react";
import type { Review } from "../../app/models/review";
import StarRating from "../../app/shared/components/StarRating";
import { showDay } from "../../lib/dates";

type Props = {
  review: Review;
  // Such as Edit and Delete for the writer
  actions?: ReactNode;
};

/** One review, with the shop's reply under it. */
export default function ReviewCard({ review, actions }: Props) {
  return (
    <Box
      component="article"
      aria-label={`Review by ${review.name}`}
    >
      {review.isHidden && (
        <Alert
          severity="info"
          sx={{ mb: 1.5 }}
        >
          The shop has hidden this review. Only you can see it.
        </Alert>
      )}
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 1.5,
          rowGap: 0.5,
        }}
      >
        <StarRating rating={review.rating} />
        {review.title && (
          <Typography
            component="h3"
            sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
          >
            {review.title}
          </Typography>
        )}
      </Box>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 0.75,
          mt: 0.5,
        }}
      >
        <span>
          {review.name}, {showDay(review.createdAt)}
          {review.updatedAt && " (changed)"}
        </span>
        <Box
          component="span"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.25,
            color: "success.main",
            fontWeight: 600,
          }}
        >
          <Verified sx={{ fontSize: 16 }} />
          Verified purchase
        </Box>
      </Typography>
      {review.text && (
        <Typography
          sx={{
            mt: 1,
            maxWidth: "70ch",
            lineHeight: 1.65,
            whiteSpace: "pre-line",
            overflowWrap: "anywhere",
          }}
        >
          {review.text}
        </Typography>
      )}
      {review.reply && (
        <Box
          sx={{
            mt: 1.5,
            ml: { sm: 2 },
            p: 1.75,
            borderRadius: 2,
            bgcolor: "action.hover",
            maxWidth: "70ch",
          }}
        >
          <Typography
            variant="body2"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              fontWeight: 700,
            }}
          >
            <Storefront sx={{ fontSize: 18 }} />
            Reply from Re-Store
            {review.repliedAt && (
              <Box
                component="span"
                sx={{ color: "text.secondary", fontWeight: 400 }}
              >
                , {showDay(review.repliedAt)}
              </Box>
            )}
          </Typography>
          <Typography
            variant="body2"
            sx={{ mt: 0.5, whiteSpace: "pre-line", overflowWrap: "anywhere" }}
          >
            {review.reply}
          </Typography>
        </Box>
      )}
      {actions && <Box sx={{ mt: 1, ml: -1 }}>{actions}</Box>}
    </Box>
  );
}
