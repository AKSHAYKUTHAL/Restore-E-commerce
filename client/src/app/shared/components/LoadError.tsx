import { Box, Button, Typography } from "@mui/material";

type Props = {
  message: string;
  onRetry: () => void;
};

/** For data that failed to load, which is different from there being none. */
export default function LoadError({ message, onRetry }: Props) {
  return (
    <Box role="alert">
      <Typography variant="h5">{message}</Typography>
      <Button
        variant="contained"
        onClick={onRetry}
        sx={{ mt: 2 }}
      >
        Try again
      </Button>
    </Box>
  );
}
