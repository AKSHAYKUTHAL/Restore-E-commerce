import { Box, Typography, useTheme } from "@mui/material";
import { Link } from "react-router-dom";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { chartColors } from "./chartColors";
import { nameLink } from "./listStyles";

type Props = {
  name: string;
  to: string;
  photo?: string;
  value: string;
  note?: string;
  // Compared with the largest of the list, from 0 to 1
  share: number;
};

/** One row of a ranked list, with a bar to compare it with the others. */
export default function SalesBar({
  name,
  to,
  photo,
  value,
  note,
  share,
}: Props) {
  const { palette } = useTheme();

  return (
    <Box
      component="li"
      sx={{ display: "flex", alignItems: "center", gap: 2, py: 1.25 }}
    >
      {photo && (
        <ProductPhoto
          src={photo}
          size={48}
        />
      )}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            gap: 2,
            mb: 0.75,
          }}
        >
          <Typography
            component={Link}
            to={to}
            noWrap
            sx={nameLink}
          >
            {name}
          </Typography>
          <Typography sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            height: 8,
            minWidth: 2,
            borderRadius: "0 4px 4px 0",
            bgcolor: chartColors[palette.mode].sales,
            transition: "width .5s var(--ease)",
          }}
          style={{ width: `${Math.max(share, 0) * 100}%` }}
        />
        {note && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            {note}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
