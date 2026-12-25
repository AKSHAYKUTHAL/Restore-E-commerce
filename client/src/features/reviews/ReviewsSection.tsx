import { RateReviewOutlined } from "@mui/icons-material";
import {
  Box,
  Button,
  Divider,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Typography,
} from "@mui/material";
import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { IProduct } from "../../app/models/product";
import type { ReviewOrder } from "../../app/models/review";
import ConfirmDialog from "../../app/shared/components/ConfirmDialog";
import { useUserInfoQuery } from "../account/accountApi";
import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import ReviewSummary from "./ReviewSummary";
import { useDeleteReviewMutation, useFetchReviewsQuery } from "./reviewsApi";

const PAGE_SIZE = 5;

const orderOptions: { value: ReviewOrder; label: string }[] = [
  { value: "Newest", label: "Newest first" },
  { value: "Highest", label: "Highest rated" },
  { value: "Lowest", label: "Lowest rated" },
];

/** What customers think of a product, and a way to add yours once you've bought it. */
export default function ReviewsSection({ product }: { product: IProduct }) {
  const { data: user } = useUserInfoQuery();
  const { hash } = useLocation();
  const section = useRef<HTMLElement>(null);
  const [orderBy, setOrderBy] = useState<ReviewOrder>("Newest");
  const [stars, setStars] = useState<number | null>(null);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [isWriting, setIsWriting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteReview] = useDeleteReviewMutation();
  const { data, isLoading } = useFetchReviewsQuery({
    productId: product.id,
    orderBy,
    stars,
    pageSize: shown,
  });
  const hasData = Boolean(data);

  // Links such as "Write a review" on an order open this part of the page
  const wantsToWrite = hash === "#write-review" && Boolean(data?.canReview);
  useEffect(() => {
    if ((hash === "#reviews" || hash === "#write-review") && hasData)
      section.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, hasData]);
  // Opens the form once, when it is allowed. Their review, if any, shows instead
  const [openedFromLink, setOpenedFromLink] = useState(false);
  if (wantsToWrite && !openedFromLink) {
    setOpenedFromLink(true);
    setIsWriting(true);
  }

  const choose = (next: { orderBy?: ReviewOrder; stars?: number | null }) => {
    if (next.orderBy) setOrderBy(next.orderBy);
    if (next.stars !== undefined) setStars(next.stars);
    setShown(PAGE_SIZE);
  };

  const others = data?.items.filter((x) => !x.isMine) ?? [];
  const count = data?.summary.count ?? 0;

  const renderInvite = () => {
    if (!data || data.mine) return null;
    if (data.canReview)
      return (
        <Button
          variant="contained"
          startIcon={<RateReviewOutlined />}
          onClick={() => setIsWriting(true)}
          sx={{ mt: 2.5 }}
        >
          Write a review
        </Button>
      );
    return (
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mt: 2.5 }}
      >
        {user ? (
          "Bought this? You can review it once your payment has gone through."
        ) : (
          <>
            <Link to="/login">Sign in</Link> to review products you've bought.
          </>
        )}
      </Typography>
    );
  };

  return (
    <Box
      component="section"
      id="reviews"
      ref={section}
      aria-labelledby="reviews-title"
      sx={{ scrollMarginTop: 96 }}
    >
      <Typography
        id="reviews-title"
        variant="h3"
        component="h2"
        sx={{ mb: 3 }}
      >
        Reviews
      </Typography>

      {isLoading || !data ? (
        <Skeleton
          variant="rounded"
          height={220}
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "320px minmax(0, 1fr)",
            },
            gap: { xs: 4, md: 6 },
            alignItems: "start",
          }}
        >
          <div>
            {count > 0 ? (
              <ReviewSummary
                summary={data.summary}
                stars={stars}
                onStars={(next) => choose({ stars: next })}
              />
            ) : (
              <Typography color="text.secondary">
                No reviews yet.{" "}
                {data.canReview && "Be the first to say what you think."}
              </Typography>
            )}
            {renderInvite()}
          </div>

          <div>
            {data.mine && (
              <Paper
                elevation={0}
                sx={{ p: { xs: 2, sm: 2.5 }, mb: 3, borderRadius: 3 }}
              >
                <Typography
                  variant="overline"
                  color="text.secondary"
                  sx={{ display: "block", fontWeight: 700, mb: 0.5 }}
                >
                  Your review
                </Typography>
                <ReviewCard
                  review={data.mine}
                  actions={
                    <>
                      <Button onClick={() => setIsWriting(true)}>Change</Button>
                      <Button
                        color="error"
                        onClick={() => setIsDeleting(true)}
                      >
                        Delete
                      </Button>
                    </>
                  }
                />
              </Paper>
            )}

            {count > 0 && (
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1.5,
                  mb: 2,
                }}
              >
                <Typography color="text.secondary">
                  {stars
                    ? `Showing ${stars}-star reviews`
                    : `Showing all ${count} ${count === 1 ? "review" : "reviews"}`}
                  {stars && (
                    <Button
                      size="small"
                      onClick={() => choose({ stars: null })}
                      sx={{ ml: 1 }}
                    >
                      Show all
                    </Button>
                  )}
                </Typography>
                <TextField
                  select
                  size="small"
                  label="Sort"
                  value={orderBy}
                  onChange={(e) =>
                    choose({ orderBy: e.target.value as ReviewOrder })
                  }
                  sx={{ minWidth: 170 }}
                >
                  {orderOptions.map((x) => (
                    <MenuItem
                      key={x.value}
                      value={x.value}
                    >
                      {x.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
            )}

            {others.map((review, i) => (
              <Fragment key={review.id}>
                {i > 0 && <Divider sx={{ my: 2.5 }} />}
                <ReviewCard review={review} />
              </Fragment>
            ))}

            {/* The API sends at most 50 at once */}
            {data.pagination.totalCount > shown && shown < 50 && (
              <Button
                variant="outlined"
                color="inherit"
                onClick={() => setShown((x) => x + PAGE_SIZE)}
                sx={{ mt: 3 }}
              >
                Show more reviews
              </Button>
            )}
          </div>
        </Box>
      )}

      {isWriting && (
        <ReviewForm
          productId={product.id}
          productName={product.name}
          review={data?.mine}
          onClose={() => setIsWriting(false)}
        />
      )}
      <ConfirmDialog
        open={isDeleting}
        title="Delete your review?"
        message="It goes away for good. You can write a new one later."
        confirmLabel="Delete review"
        cancelLabel="Keep it"
        onConfirm={() => {
          setIsDeleting(false);
          deleteReview(product.id);
        }}
        onCancel={() => setIsDeleting(false)}
      />
    </Box>
  );
}
