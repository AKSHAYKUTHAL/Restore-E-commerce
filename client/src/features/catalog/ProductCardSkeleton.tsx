import { Box, Skeleton } from "@mui/material";

export default function ProductCardSkeleton() {
  return (
    <Box>
      <Skeleton
        variant="rounded"
        sx={{ aspectRatio: "1", height: "auto", borderRadius: "20px" }}
      />
      <Skeleton sx={{ mt: 1.5, width: "75%" }} />
      <Skeleton sx={{ width: "30%" }} />
    </Box>
  );
}
