import { Box, Skeleton } from "@mui/material";
import type { ReactNode } from "react";
import LoadError from "../../../app/shared/components/LoadError";

type Props<T> = {
  query: {
    // Still the previous period while another one loads
    data?: T;
    currentData?: T;
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    refetch: () => void;
  };
  errorMessage: string;
  children: (data: T) => ReactNode;
};

/** The numbers of a period, or that they are loading or failed to load. */
export default function AnalyticsView<T>({
  query,
  errorMessage,
  children,
}: Props<T>) {
  const { data, currentData, isLoading, isFetching, isError, refetch } = query;

  if (isLoading)
    return (
      <Skeleton
        variant="rounded"
        height={560}
        sx={{ borderRadius: 3 }}
      />
    );

  if (!data || (isError && !isFetching))
    return (
      <LoadError
        message={errorMessage}
        onRetry={refetch}
      />
    );

  return (
    <Box
      aria-busy={!currentData}
      sx={{
        display: "grid",
        // Lets long names shorten instead of widening the page
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: 3,
        opacity: currentData ? 1 : 0.5,
        transition: "opacity .2s",
      }}
    >
      {children(data)}
    </Box>
  );
}
