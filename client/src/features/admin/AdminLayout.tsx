import { Box } from "@mui/material";
import { NavLink, Outlet } from "react-router-dom";

const sections = [
  { label: "Dashboard", to: "/admin" },
  { label: "Products", to: "/admin/products" },
  { label: "Orders", to: "/admin/orders" },
];

export default function AdminLayout() {
  return (
    <>
      <Box
        component="nav"
        aria-label="Admin"
        sx={{
          display: "flex",
          gap: { xs: 2.5, sm: 4 },
          mb: { xs: 3, md: 5 },
          borderBottom: 1,
          borderColor: "divider",
          "& a": {
            pb: 1.5,
            mb: "-1px",
            color: "text.secondary",
            fontWeight: 700,
            textDecoration: "none",
            borderBottom: "3px solid transparent",
            "&:hover": { color: "text.primary" },
            "&.active": {
              color: "text.primary",
              borderBottomColor: "var(--jacket)",
            },
          },
        }}
      >
        {sections.map(({ label, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/admin"}
          >
            {label}
          </NavLink>
        ))}
      </Box>
      <Outlet />
    </>
  );
}
