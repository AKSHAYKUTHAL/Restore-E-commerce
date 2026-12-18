import { ImageNotSupportedOutlined } from "@mui/icons-material";
import { Box } from "@mui/material";
import { useState } from "react";

type Props = {
  src: string;
  size: number;
};

/** A small product photo. Older orders can refer to images that no longer exist. */
export default function ProductPhoto({ src, size }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
        overflow: "hidden",
        borderRadius: 1.5,
        bgcolor: "action.hover",
        color: "text.secondary",
      }}
    >
      {failed ? (
        <ImageNotSupportedOutlined fontSize="small" />
      ) : (
        <Box
          component="img"
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
    </Box>
  );
}
