import { LinearProgress, type SxProps } from "@mui/material";
import { useAppSelector } from "../store/store";

type Props = {
  sx: SxProps;
};

/** A thin line while anything is loading or saving. */
export default function LoadingBar({ sx }: Props) {
  const { pendingRequests } = useAppSelector((state) => state.ui);
  if (pendingRequests === 0) return null;

  return (
    <LinearProgress
      aria-label="Loading"
      sx={{
        height: 2,
        bgcolor: "transparent",
        "& .MuiLinearProgress-bar": { bgcolor: "var(--jacket)" },
        ...sx,
      }}
    />
  );
}
