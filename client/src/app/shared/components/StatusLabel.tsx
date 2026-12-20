import { alpha, Box, type SxProps } from "@mui/material";

type Props = {
  label: string;
  color: "success" | "info" | "warning" | "error" | "neutral";
  sx?: SxProps;
};

/** A quiet label with a dot, for how something is doing. */
export default function StatusLabel({ label, color, sx }: Props) {
  return (
    <Box
      component="span"
      sx={[
        ({ palette }) => {
          const main =
            color === "neutral" ? palette.text.secondary : palette[color].main;
          return {
            display: "inline-flex",
            alignItems: "center",
            gap: 0.9,
            px: 1.1,
            py: 0.4,
            borderRadius: "6px",
            // The dot has the colour, and the text stays easy to read
            bgcolor: alpha(main, palette.mode === "dark" ? 0.18 : 0.1),
            color: "text.primary",
            fontSize: ".84rem",
            fontWeight: 600,
            lineHeight: 1.4,
            "&::before": {
              content: '""',
              flexShrink: 0,
              width: 7,
              height: 7,
              borderRadius: "50%",
              bgcolor: main,
            },
          };
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {label}
    </Box>
  );
}
