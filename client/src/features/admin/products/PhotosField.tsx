import {
  AddPhotoAlternateOutlined,
  ArrowBack,
  ArrowForward,
  DeleteOutline,
} from "@mui/icons-material";
import {
  Box,
  FormHelperText,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { useController, type Control } from "react-hook-form";
import { MAX_PHOTOS } from "../../../lib/merchandising";
import type {
  PhotoInput,
  ProductInput,
  ProductOutput,
} from "../../../lib/schemas/productSchema";

const MEGABYTE = 1024 * 1024;
const MAX_MEGABYTES = 10;
// The server refuses larger requests
const MAX_TOGETHER = 25;

type Props = {
  control: Control<ProductInput, undefined, ProductOutput>;
};

/** The photos of a product, in the order shoppers see them. */
export default function PhotosField({ control }: Props) {
  const { field, fieldState } = useController({ control, name: "photos" });
  const [refusal, setRefusal] = useState<string>();
  const photos: PhotoInput[] = field.value;

  const change = (next: PhotoInput[]) => {
    setRefusal(undefined);
    field.onChange(next);
  };

  const move = (index: number, step: 1 | -1) => {
    const next = [...photos];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    change(next);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
    maxSize: MAX_MEGABYTES * MEGABYTE,
    onDrop: (files, [rejection]) => {
      const room = MAX_PHOTOS - photos.length;
      const added = files
        .slice(0, room)
        .map((file) => ({ url: URL.createObjectURL(file), file }));
      const next = [...photos, ...added];
      const size = next.reduce((sum, x) => sum + (x.file?.size ?? 0), 0);

      if (size > MAX_TOGETHER * MEGABYTE)
        return setRefusal(
          `New photos can be at most ${MAX_TOGETHER} MB together. Save some first, and then add the others.`,
        );

      if (added.length > 0) change(next);
      if (files.length > room)
        setRefusal(`A product can have at most ${MAX_PHOTOS} photos`);
      else if (rejection)
        setRefusal(
          rejection.errors[0].code === "file-too-large"
            ? `A photo can be at most ${MAX_MEGABYTES} MB`
            : "Please choose PNG, JPG or WebP photos",
        );
    },
  });

  const error = refusal ?? fieldState.error?.message;

  return (
    <div>
      {photos.length > 0 && (
        <Box
          component="ol"
          aria-label="Photos"
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(124px, 1fr))",
            gap: 1.5,
            listStyle: "none",
            m: 0,
            mb: 1.5,
            p: 0,
          }}
        >
          {photos.map(({ url }, index) => (
            <li key={url}>
              <Box sx={{ position: "relative" }}>
                <Box
                  component="img"
                  src={url}
                  alt=""
                  sx={{
                    display: "block",
                    width: "100%",
                    aspectRatio: "1",
                    objectFit: "cover",
                    borderRadius: 2,
                  }}
                />
                {index === 0 && (
                  <Box
                    sx={{
                      position: "absolute",
                      top: 8,
                      left: 8,
                      px: 1,
                      borderRadius: 999,
                      bgcolor: "var(--night)",
                      color: "#fff",
                      fontSize: ".8rem",
                      fontWeight: 700,
                      lineHeight: "22px",
                    }}
                  >
                    Main photo
                  </Box>
                )}
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Tooltip title="Move forward">
                  <span>
                    <IconButton
                      aria-label={`Move photo ${index + 1} forward`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowBack fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Move back">
                  <span>
                    <IconButton
                      aria-label={`Move photo ${index + 1} back`}
                      disabled={index === photos.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowForward fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Remove">
                  <IconButton
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => change(photos.filter((_, i) => i !== index))}
                  >
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </li>
          ))}
        </Box>
      )}

      {photos.length < MAX_PHOTOS && (
        <Box
          {...getRootProps()}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            p: 2,
            borderRadius: 2,
            border: "2px dashed",
            borderColor: error
              ? "error.main"
              : isDragActive
                ? "primary.main"
                : "divider",
            bgcolor: isDragActive ? "action.hover" : "transparent",
            cursor: "pointer",
            "&:hover": { borderColor: "primary.main" },
          }}
        >
          <input
            {...getInputProps()}
            aria-label="Add photos"
          />
          <AddPhotoAlternateOutlined
            sx={{ fontSize: 40, color: "text.secondary" }}
          />
          <div>
            <Typography sx={{ fontWeight: 700 }}>
              {photos.length === 0 ? "Add photos" : "Add more photos"}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Drop them here, or click to choose. At most {MAX_PHOTOS}.
            </Typography>
          </div>
        </Box>
      )}
      {error && (
        <FormHelperText
          error
          sx={{ mx: 1.75 }}
        >
          {error}
        </FormHelperText>
      )}
    </div>
  );
}
