import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { findProduct, nameLink } from "./listStyles";

type Props = {
  name: string;
  photo: string;
  note: string;
  children: ReactNode;
};

export default function ProductLine({ name, photo, note, children }: Props) {
  return (
    <Box
      component="li"
      sx={{ display: "flex", alignItems: "center", gap: 2, py: 1.25 }}
    >
      <ProductPhoto
        src={photo}
        size={48}
      />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          component={Link}
          to={findProduct(name)}
          noWrap
          sx={{ ...nameLink, display: "block" }}
        >
          {name}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {note}
        </Typography>
      </Box>
      {children}
    </Box>
  );
}
