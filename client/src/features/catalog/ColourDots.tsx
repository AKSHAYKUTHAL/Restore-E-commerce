import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import type { ProductColour } from "../../app/models/product";
import { getColour } from "../../lib/colours";

type Props = {
  colours: ProductColour[];
  // The product that is shown now
  currentId: number;
  size?: number;
  max?: number;
  // Undefined when the pointer leaves
  onPeek?: (photo?: string) => void;
};

/** A dot for each colour of a model, which opens the product in that colour. */
export default function ColourDots({
  colours,
  currentId,
  size = 18,
  max = 6,
  onPeek,
}: Props) {
  const hidden = colours.length - max;

  return (
    <Box
      component="ul"
      aria-label="Colours"
      onPointerLeave={() => onPeek?.()}
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 0.25,
        listStyle: "none",
        m: 0,
        // The room around each dot is for fingers
        ml: -0.5,
        p: 0,
      }}
    >
      {colours.slice(0, max).map(({ id, name, colour, pictureUrl }) => {
        const isCurrent = id === currentId;
        return (
          <li key={id}>
            <Box
              component={Link}
              to={`/catalog/${id}`}
              aria-label={`${name}${colour ? `, ${colour}` : ""}`}
              aria-current={isCurrent || undefined}
              title={colour ?? name}
              onPointerEnter={(e) =>
                e.pointerType === "mouse" && onPeek?.(pictureUrl)
              }
              sx={{
                display: "block",
                p: 0.5,
                borderRadius: "50%",
                "&::before": {
                  content: '""',
                  display: "block",
                  width: size,
                  height: size,
                  borderRadius: "50%",
                  bgcolor: getColour(colour),
                  // A ring that also shows around white and black
                  border: "1px solid rgb(128 140 160 / .6)",
                  outline: isCurrent ? "2px solid" : "none",
                  outlineColor: "var(--ring)",
                  outlineOffset: 2,
                },
                "--ring": ({ palette }) => palette.text.primary,
              }}
            />
          </li>
        );
      })}
      {hidden > 0 && (
        <Typography
          component="li"
          variant="body2"
          color="text.secondary"
        >
          +{hidden}
        </Typography>
      )}
    </Box>
  );
}
