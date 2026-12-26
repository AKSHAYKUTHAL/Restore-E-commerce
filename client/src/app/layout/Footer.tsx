import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useFetchCategoriesQuery } from "../../features/catalog/catalogApi";
import { useOpenCatalog } from "../../lib/hooks/useOpenCatalog";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import { shopInfo } from "../../lib/shopInfo";
import { currencyFormat } from "../../lib/util";

const linkStyles = {
  color: "inherit",
  textDecoration: "none",
  "&:hover": { color: "var(--jacket)" },
};

export default function Footer() {
  const openCategory = useOpenCategory();
  const openCatalog = useOpenCatalog();
  const { data: categories = [] } = useFetchCategoriesQuery();

  const columns: {
    title: string;
    links: { label: string; to: string; onClick?: () => void }[];
  }[] = [
    {
      title: "Shop",
      links: [
        ...categories.map(({ name }) => ({
          label: name,
          to: "/catalog",
          onClick: () => openCategory(name),
        })),
        {
          label: "On sale",
          to: "/catalog",
          onClick: () => openCatalog({ onSale: true }),
        },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "Delivery", to: "/contacts#delivery" },
        { label: "Returns", to: "/contacts#returns" },
        { label: "Questions", to: "/contacts#questions" },
        { label: "Contact", to: "/contacts#contact" },
        { label: "Privacy", to: "/privacy" },
        { label: "Terms", to: "/terms" },
      ],
    },
    {
      title: "Yours",
      links: [
        { label: "Your account", to: "/account" },
        { label: "Your orders", to: "/orders" },
        { label: "Your favourites", to: "/favourites" },
        { label: "Cart", to: "/cart" },
      ],
    },
  ];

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
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(3, minmax(0, 1fr)) minmax(0, 1.4fr)",
          },
          gap: 4,
        }}
      >
        {columns.map(({ title, links }) => (
          <div key={title}>
            <Typography
              variant="h6"
              component="h2"
              sx={{ mb: 1.5, color: "#fff" }}
            >
              {title}
            </Typography>
            <Box
              component="ul"
              sx={{ display: "grid", gap: 1, listStyle: "none", m: 0, p: 0 }}
            >
              {links.map(({ label, to, onClick }) => (
                <li key={label}>
                  <Box
                    component={Link}
                    to={to}
                    onClick={onClick}
                    sx={linkStyles}
                  >
                    {label}
                  </Box>
                </li>
              ))}
            </Box>
          </div>
        ))}
        <Typography sx={{ maxWidth: "38ch" }}>
          Delivery costs {currencyFormat(shopInfo.deliveryFee)}, and is free on
          orders over {currencyFormat(shopInfo.freeDeliveryOver)}.
        </Typography>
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
