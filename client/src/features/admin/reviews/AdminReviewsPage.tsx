import {
  ChatBubbleOutline,
  DeleteOutline,
  Storefront,
  VisibilityOffOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Skeleton,
  TextField,
  Typography,
} from "@mui/material";
import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import type { AdminReview, AdminReviewState } from "../../../app/models/review";
import AppPagination from "../../../app/shared/components/AppPagination";
import ConfirmDialog from "../../../app/shared/components/ConfirmDialog";
import LoadError from "../../../app/shared/components/LoadError";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import StarRating from "../../../app/shared/components/StarRating";
import { showDay } from "../../../lib/dates";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import {
  useDeleteAdminReviewMutation,
  useFetchAdminReviewsQuery,
  useReplyToReviewMutation,
  useSetReviewHiddenMutation,
} from "../../reviews/reviewsApi";
import ListToolbar from "../components/ListToolbar";
import PageHeader from "../components/PageHeader";
import ViewTabs from "../components/ViewTabs";

const defaults = { search: "", stars: "", state: "" };

const starOptions = [
  { value: "", label: "Any stars" },
  ...[5, 4, 3, 2, 1].map((n) => ({
    value: String(n),
    label: `${n} ${n === 1 ? "star" : "stars"}`,
  })),
];

const isState = (value: string): value is AdminReviewState =>
  ["", "NoReply", "Hidden"].includes(value);

/** Every review, to answer, hide from the shop, or remove. */
export default function AdminReviewsPage() {
  const { filters, pageNumber, setFilters, setPageNumber, reset } =
    useUrlFilters(defaults);
  const state = isState(filters.state) ? filters.state : "";
  const stars = starOptions.some((x) => x.value === filters.stars)
    ? filters.stars
    : "";
  const { data, currentData, isLoading, isError, refetch } =
    useFetchAdminReviewsQuery({
      searchTerm: filters.search,
      stars,
      state,
      pageNumber,
    });
  const [deleting, setDeleting] = useState<AdminReview | null>(null);
  const [deleteReview] = useDeleteAdminReviewMutation();

  const renderList = () => {
    if (isLoading)
      return [1, 2, 3].map((x) => (
        <Skeleton
          key={x}
          variant="rounded"
          height={120}
          sx={{ m: 2 }}
        />
      ));

    if (isError || !data)
      return (
        <Box sx={{ p: 3 }}>
          <LoadError
            message="The reviews couldn't be loaded"
            onRetry={refetch}
          />
        </Box>
      );

    if (data.items.length === 0)
      return (
        <Box sx={{ px: 3, pt: 1, pb: 4 }}>
          <Typography variant="h5">
            {data.counts.all === 0 ? "No reviews yet" : "No reviews here"}
          </Typography>
          {data.counts.all > 0 && (
            <Button
              variant="outlined"
              color="inherit"
              onClick={reset}
              sx={{ mt: 2 }}
            >
              Show all reviews
            </Button>
          )}
        </Box>
      );

    return (
      <Box
        aria-busy={!currentData}
        sx={{ opacity: currentData ? 1 : 0.5, transition: "opacity .2s" }}
      >
        {data.items.map((review, i) => (
          <Fragment key={review.id}>
            {i > 0 && <Divider />}
            <ReviewRow
              review={review}
              onDelete={() => setDeleting(review)}
            />
          </Fragment>
        ))}
        <Box sx={{ display: "flow-root", px: { xs: 2, sm: 3 } }}>
          <AppPagination
            metadata={data.pagination}
            onPageChange={setPageNumber}
          />
        </Box>
      </Box>
    );
  };

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Answer customers, and hide reviews that break the rules."
      />
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, overflow: "clip" }}
      >
        <ViewTabs
          label="Reviews"
          value={state}
          options={[
            { value: "", label: "All", count: data?.counts.all },
            {
              value: "NoReply",
              label: "Not answered",
              count: data?.counts.noReply,
            },
            { value: "Hidden", label: "Hidden", count: data?.counts.hidden },
          ]}
          onChange={(value) => setFilters({ state: value })}
        />
        <ListToolbar
          searchLabel="Search by product, customer or words"
          search={filters.search}
          onSearch={(search) => setFilters({ search })}
          filters={[
            {
              key: "stars",
              label: "Stars",
              value: stars,
              options: starOptions,
            },
          ]}
          onFilter={setFilters}
        />
        {renderList()}
      </Paper>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this review?"
        message={`The review by ${deleting?.name} goes away for good, and stops counting towards the rating. To keep it but take it out of the shop, hide it instead.`}
        confirmLabel="Delete review"
        cancelLabel="Keep it"
        onConfirm={() => {
          if (deleting) deleteReview(deleting.id);
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

function ReviewRow({
  review,
  onDelete,
}: {
  review: AdminReview;
  onDelete: () => void;
}) {
  const [isReplying, setIsReplying] = useState(false);
  const [reply, setReply] = useState(review.reply ?? "");
  const [saveReply, { isLoading: isSaving }] = useReplyToReviewMutation();
  const [setHidden, { isLoading: isHiding }] = useSetReviewHiddenMutation();

  const send = async () => {
    try {
      await saveReply({ id: review.id, reply }).unwrap();
      setIsReplying(false);
    } catch {
      // Shown as a popup
    }
  };

  return (
    <Box
      component="article"
      sx={{
        display: "grid",
        gridTemplateColumns: "56px minmax(0, 1fr)",
        gap: 2,
        px: { xs: 2, sm: 3 },
        py: 2.5,
        opacity: review.isHidden ? 0.75 : 1,
      }}
    >
      <Box
        component={Link}
        to={`/catalog/${review.productId}#reviews`}
        aria-hidden
        tabIndex={-1}
      >
        <ProductPhoto
          src={review.pictureUrl}
          size={56}
        />
      </Box>
      <div>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 1,
          }}
        >
          <Typography
            component={Link}
            to={`/catalog/${review.productId}#reviews`}
            sx={{
              fontWeight: 700,
              color: "text.primary",
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            {review.productName}
          </Typography>
          {review.isHidden && (
            <Chip
              size="small"
              label="Hidden"
              icon={<VisibilityOffOutlined />}
            />
          )}
          {!review.reply && !review.isHidden && (
            <Chip
              size="small"
              color="warning"
              variant="outlined"
              label="Not answered"
            />
          )}
        </Box>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 1.5,
            mt: 0.5,
          }}
        >
          <StarRating rating={review.rating} />
          {review.title && (
            <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
              {review.title}
            </Typography>
          )}
        </Box>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.25, overflowWrap: "anywhere" }}
        >
          {review.name}
          {review.email && ` (${review.email})`}, {showDay(review.createdAt)}
          {review.updatedAt && ", changed later"}
        </Typography>
        {review.text && (
          <Typography
            sx={{
              mt: 1,
              maxWidth: "80ch",
              whiteSpace: "pre-line",
              overflowWrap: "anywhere",
            }}
          >
            {review.text}
          </Typography>
        )}

        {review.reply && !isReplying && (
          <Box
            sx={{
              mt: 1.5,
              p: 1.5,
              borderRadius: 2,
              bgcolor: "action.hover",
              maxWidth: "80ch",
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
              Your reply
              {review.repliedAt && `, ${showDay(review.repliedAt)}`}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mt: 0.5, whiteSpace: "pre-line", overflowWrap: "anywhere" }}
            >
              {review.reply}
            </Typography>
          </Box>
        )}

        {isReplying && (
          <Box sx={{ mt: 1.5, maxWidth: "80ch" }}>
            <TextField
              label="Your reply"
              placeholder="Thank them, or explain what you'll do about it"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              fullWidth
              multiline
              minRows={3}
              autoFocus
              helperText={`Shown under the review, and the customer is told. ${reply.length} of 1000`}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
              <LoadingButton
                variant="contained"
                loading={isSaving}
                disabled={reply.trim() === (review.reply ?? "")}
                onClick={send}
              >
                {review.reply ? "Save reply" : "Send reply"}
              </LoadingButton>
              <Button
                color="inherit"
                onClick={() => {
                  setReply(review.reply ?? "");
                  setIsReplying(false);
                }}
              >
                Cancel
              </Button>
              {review.reply && (
                <Button
                  color="error"
                  onClick={() => setReply("")}
                  sx={{ ml: "auto" }}
                >
                  Remove reply
                </Button>
              )}
            </Box>
          </Box>
        )}

        {!isReplying && (
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 0.5,
              mt: 1,
              ml: -1,
            }}
          >
            <Button
              startIcon={<ChatBubbleOutline />}
              onClick={() => setIsReplying(true)}
            >
              {review.reply ? "Change reply" : "Reply"}
            </Button>
            <LoadingButton
              color="inherit"
              loading={isHiding}
              startIcon={
                review.isHidden ? (
                  <VisibilityOutlined />
                ) : (
                  <VisibilityOffOutlined />
                )
              }
              onClick={() =>
                setHidden({ id: review.id, isHidden: !review.isHidden })
              }
            >
              {review.isHidden ? "Show in shop" : "Hide from shop"}
            </LoadingButton>
            <Button
              color="error"
              startIcon={<DeleteOutline />}
              onClick={onDelete}
            >
              Delete
            </Button>
          </Box>
        )}
      </div>
    </Box>
  );
}
