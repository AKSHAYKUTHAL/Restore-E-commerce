import { Box } from "@mui/material";
import { Link } from "react-router-dom";
import { useFetchCategoriesQuery } from "../../features/catalog/catalogApi";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";

const linkStyles = {
  color: "inherit",
  textDecoration: "none",
  "&:hover": { color: "var(--jacket)" },
};

export default function Footer() {
  const openCategory = useOpenCategory();
  const { data: categories = [] } = useFetchCategoriesQuery();

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: "var(--night)",
        color: "#dbe6f6",
        overflow: "hidden",
        px: "var(--gutter)",
        pt: 7,
      }}
    >
      <Box
        component="nav"
        aria-label="Footer"
        sx={{ display: "flex", flexWrap: "wrap", gap: "14px 32px" }}
      >
        {categories.map(({ name }) => (
          <Box
            key={name}
            component={Link}
            to="/catalog"
            onClick={() => openCategory(name)}
            sx={linkStyles}
          >
            {name}
          </Box>
        ))}
        <Box
          component={Link}
          to="/orders"
          sx={{ ...linkStyles, ml: { sm: "auto" } }}
        >
          Your orders
        </Box>
        <Box
          component={Link}
          to="/cart"
          sx={linkStyles}
        >
          Cart
        </Box>
      </Box>
      <Box
        aria-hidden
        sx={{
          mt: 5,
          mb: "-0.2em",
          fontSize: "17.4vw",
          fontWeight: 900,
          fontStretch: "125%",
          letterSpacing: "-0.06em",
          lineHeight: 0.9,
          whiteSpace: "nowrap",
          color: "#12305f",
        }}
      >
        Re-Store
      </Box>
    </Box>
  );
}
