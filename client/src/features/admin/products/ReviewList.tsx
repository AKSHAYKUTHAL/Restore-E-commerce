import { Box, Typography } from "@mui/material";
import type { Review } from "../../../lib/productChanges";

type Props = {
  reviews: Review[];
};

// Descriptions can be long
const atMostThreeLines = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 3,
  overflow: "hidden",
  overflowWrap: "anywhere",
} as const;

/** Old and new values of each product, with the problems first. */
export default function ReviewList({ reviews }: Props) {
  const shown = [
    ...reviews.filter((x) => x.errors.length > 0),
    ...reviews.filter((x) => x.errors.length === 0 && x.lines.length > 0),
  ];

  return (
    <Box
      component="ul"
      aria-label="Changes"
      // So the keyboard can scroll it
      tabIndex={0}
      sx={{
        m: 0,
        p: 0,
        listStyle: "none",
        maxHeight: 340,
        overflowY: "auto",
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
      }}
    >
      {shown.map(({ key, title, lines, errors }) => (
        <Box
          key={key}
          component="li"
          sx={{
            px: 2,
            py: 1.25,
            "& + li": { borderTop: 1, borderColor: "divider" },
          }}
        >
          <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
            {title}
          </Typography>
          {errors.map((error) => (
            <Typography
              key={error}
              variant="body2"
              color="error"
            >
              {error}
            </Typography>
          ))}
          {lines.map(({ label, from, to, note }) => (
            <Typography
              key={label}
              component="div"
              variant="body2"
              sx={atMostThreeLines}
            >
              {label}:{" "}
              {from !== undefined && (
                <Box
                  component="span"
                  sx={{ color: "text.secondary" }}
                >
                  {from} →{" "}
                </Box>
              )}
              <strong>{to}</strong>
              {note && ` (${note})`}
            </Typography>
          ))}
        </Box>
      ))}
    </Box>
  );
}
