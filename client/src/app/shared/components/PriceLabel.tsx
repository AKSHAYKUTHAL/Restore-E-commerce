import { Box, type SxProps } from "@mui/material";
import { currencyFormat } from "../../../lib/util";

type Props = {
  price: number;
  // Only during a sale
  originalPrice?: number | null;
  sx?: SxProps;
};

// For screen readers only
const hidden = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

/** A price, with the normal price crossed out during a sale. */
export default function PriceLabel({ price, originalPrice, sx }: Props) {
  if (!originalPrice) return currencyFormat(price);

  return (
    <Box
      component="span"
      sx={sx}
    >
      <Box
        component="span"
        sx={{ color: "text.primary", fontWeight: 700 }}
      >
        {currencyFormat(price)}
      </Box>{" "}
      <Box
        component="s"
        sx={{ color: "text.secondary", fontWeight: 400, fontSize: ".88em" }}
      >
        <span style={hidden}>Normal price </span>
        {currencyFormat(originalPrice)}
      </Box>
    </Box>
  );
}
