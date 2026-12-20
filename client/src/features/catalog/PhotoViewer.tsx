import { ArrowBack, ArrowForward, Close } from "@mui/icons-material";
import { Box, Dialog, IconButton } from "@mui/material";
import type { KeyboardEvent } from "react";
import PhotoStrip from "./PhotoStrip";

type Props = {
  photos: string[];
  index: number;
  name: string;
  onChange: (index: number) => void;
  onClose: () => void;
};

const buttonStyles = {
  position: "absolute",
  zIndex: 1,
  color: "#fff",
  bgcolor: "rgb(255 255 255 / .14)",
  "&:hover": { bgcolor: "rgb(255 255 255 / .26)" },
  "&.Mui-disabled": { color: "rgb(255 255 255 / .3)" },
};

/** The photos as large as the screen. */
export default function PhotoViewer({
  photos,
  index,
  name,
  onChange,
  onClose,
}: Props) {
  const last = photos.length - 1;
  const go = (step: number) =>
    onChange(Math.min(Math.max(index + step, 0), last));

  const handleKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    go(step);
  };

  return (
    <Dialog
      open
      fullScreen
      onClose={onClose}
      onKeyDown={handleKey}
      aria-label={`Photos of ${name}`}
      slotProps={{ paper: { sx: { bgcolor: "#050d1c", color: "#fff" } } }}
    >
      <IconButton
        aria-label="Close"
        autoFocus
        onClick={onClose}
        sx={{ ...buttonStyles, top: 16, right: 16 }}
      >
        <Close />
      </IconButton>
      <PhotoStrip
        photos={photos}
        index={index}
        onChange={onChange}
        label={name}
        fit="contain"
      />
      {last > 0 && (
        <>
          <IconButton
            aria-label="Previous photo"
            disabled={index === 0}
            onClick={() => go(-1)}
            sx={{ ...buttonStyles, top: "50%", left: 16 }}
          >
            <ArrowBack />
          </IconButton>
          <IconButton
            aria-label="Next photo"
            disabled={index === last}
            onClick={() => go(1)}
            sx={{ ...buttonStyles, top: "50%", right: 16 }}
          >
            <ArrowForward />
          </IconButton>
          <Box
            role="status"
            sx={{
              position: "absolute",
              bottom: 20,
              width: "100%",
              textAlign: "center",
              fontWeight: 600,
              pointerEvents: "none",
            }}
          >
            {index + 1} of {photos.length}
          </Box>
        </>
      )}
    </Dialog>
  );
}
