import { AddPhotoAlternateOutlined } from "@mui/icons-material";
import { Box, FormHelperText, Typography } from "@mui/material";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  useController,
  type FieldPath,
  type FieldValues,
  type UseControllerProps,
} from "react-hook-form";

const MAX_MEGABYTES = 10;

type Props<T extends FieldValues, Output> = {
  // The chosen photo, or else the saved one
  preview?: string;
} & UseControllerProps<T, FieldPath<T>, Output>;

export default function AppDropzone<T extends FieldValues, Output>({
  preview,
  ...controller
}: Props<T, Output>) {
  const { fieldState, field } = useController(controller);
  const [refusal, setRefusal] = useState<string>();

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
    maxSize: MAX_MEGABYTES * 1024 * 1024,
    multiple: false,
    onDrop: ([file], [rejection]) => {
      if (file) field.onChange(file);
      if (!rejection) return setRefusal(undefined);
      setRefusal(
        rejection.errors[0].code === "file-too-large"
          ? `The photo can be at most ${MAX_MEGABYTES} MB`
          : "Please choose one PNG, JPG or WebP photo",
      );
    },
  });

  const error = refusal ?? fieldState.error?.message;

  return (
    <div>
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
          aria-label="Photo"
        />
        {preview ? (
          <Box
            component="img"
            src={preview}
            alt=""
            sx={{ width: 72, height: 72, objectFit: "cover", borderRadius: 1.5 }}
          />
        ) : (
          <AddPhotoAlternateOutlined
            sx={{ fontSize: 44, color: "text.secondary" }}
          />
        )}
        <div>
          <Typography sx={{ fontWeight: 700 }}>
            {preview ? "Replace the photo" : "Add a photo"}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Drop it here, or click to choose
          </Typography>
        </div>
      </Box>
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
