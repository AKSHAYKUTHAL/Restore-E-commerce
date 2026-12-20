import { Box } from "@mui/material";
import { useLayoutEffect, useRef, type RefObject } from "react";

type Props = {
  photos: string[];
  index: number;
  onChange: (index: number) => void;
  label: string;
  fit: "cover" | "contain";
  // The photo that is in sight
  photoRef?: RefObject<HTMLImageElement | null>;
  onOpen?: () => void;
};

/** Photos next to each other, to swipe through. */
export default function PhotoStrip({
  photos,
  index,
  onChange,
  label,
  fit,
  photoRef,
  onOpen,
}: Props) {
  const strip = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = strip.current;
    if (!box) return;
    const isThere = Math.round(box.scrollLeft / box.clientWidth) === index;
    if (!isThere) box.scrollTo({ left: index * box.clientWidth });
  }, [index]);

  return (
    <Box
      ref={strip}
      role="group"
      aria-label={label}
      onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
        const position = scrollLeft / clientWidth;
        const next = Math.round(position);
        // Only once it has nearly stopped, and not for every photo on the way
        if (next !== index && Math.abs(position - next) < 0.05) onChange(next);
      }}
      sx={{
        display: "flex",
        width: "100%",
        height: "100%",
        overflowX: "auto",
        scrollSnapType: "x mandatory",
        scrollbarWidth: "none",
        "& img": {
          flex: "0 0 100%",
          width: "100%",
          height: "100%",
          objectFit: fit,
          scrollSnapAlign: "start",
        },
      }}
    >
      {photos.map((url, i) => (
        <img
          key={url}
          ref={i === index ? photoRef : undefined}
          src={url}
          alt={`${label}, photo ${i + 1} of ${photos.length}`}
          loading={i === index ? "eager" : "lazy"}
          onClick={onOpen}
        />
      ))}
    </Box>
  );
}
