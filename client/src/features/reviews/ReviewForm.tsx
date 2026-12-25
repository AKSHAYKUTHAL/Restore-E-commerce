import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormHelperText,
  Rating,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { toast } from "react-toastify";
import type { Review } from "../../app/models/review";
import { getErrorMessage } from "../../lib/getErrorMessage";
import { useCreateReviewMutation, useUpdateReviewMutation } from "./reviewsApi";

const ratingWords = ["", "Poor", "Not great", "Okay", "Good", "Excellent"];

type Props = {
  productId: number;
  productName: string;
  // Changes this one, instead of writing a new one
  review?: Review | null;
  onClose: () => void;
};

/** Stars, a title and words. Only the stars are needed. */
export default function ReviewForm({
  productId,
  productName,
  review,
  onClose,
}: Props) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [hover, setHover] = useState(-1);
  const [title, setTitle] = useState(review?.title ?? "");
  const [text, setText] = useState(review?.text ?? "");
  const [needsStars, setNeedsStars] = useState(false);
  const [create, created] = useCreateReviewMutation();
  const [update, updated] = useUpdateReviewMutation();
  const { isLoading, error } = review ? updated : created;

  const save = async () => {
    if (rating === 0) {
      setNeedsStars(true);
      return;
    }
    const body = { productId, review: { rating, title, text } };
    try {
      await (review ? update(body) : create(body)).unwrap();
      toast.success(
        review ? "Your review is changed" : "Thank you for your review",
      );
      onClose();
    } catch {
      // Shown above the buttons
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {review ? "Change your review" : "Write a review"}
        <Typography color="text.secondary">{productName}</Typography>
      </DialogTitle>
      <DialogContent>
        <Typography
          id="review-stars"
          sx={{ fontWeight: 600 }}
        >
          How many stars?
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 0.5 }}>
          <Rating
            name="rating"
            aria-labelledby="review-stars"
            value={rating}
            size="large"
            onChange={(_, value) => {
              setRating(value ?? 0);
              setNeedsStars(false);
            }}
            onChangeActive={(_, value) => setHover(value)}
          />
          <Typography color="text.secondary">
            {ratingWords[hover !== -1 ? hover : rating]}
          </Typography>
        </Box>
        {needsStars && (
          <FormHelperText error>Choose 1 to 5 stars</FormHelperText>
        )}

        <TextField
          label="Title (optional)"
          placeholder="Such as: Great grip on icy days"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          fullWidth
          slotProps={{ htmlInput: { maxLength: 100 } }}
          sx={{ mt: 3 }}
        />
        <TextField
          label="Your review (optional)"
          placeholder="What did you like? How does it fit? Would you buy it again?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          fullWidth
          multiline
          minRows={4}
          helperText={`${text.length} of 2000`}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
          sx={{ mt: 2.5 }}
        />
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1 }}
        >
          Your review shows with your first name and the first letter of your
          last name.
        </Typography>
        {error && (
          <Alert
            severity="error"
            sx={{ mt: 2 }}
          >
            {getErrorMessage(
              error,
              "Your review wasn't saved. Please try again",
            )}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          color="inherit"
          onClick={onClose}
        >
          Cancel
        </Button>
        <LoadingButton
          variant="contained"
          loading={isLoading}
          onClick={save}
        >
          {review ? "Save changes" : "Post review"}
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}
