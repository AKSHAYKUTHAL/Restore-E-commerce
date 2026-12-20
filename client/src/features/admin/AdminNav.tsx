import {
  AddShoppingCart,
  GroupOutlined,
  HomeOutlined,
  InsertChartOutlined,
  Inventory2Outlined,
  LocalShippingOutlined,
  SellOutlined,
  StorefrontOutlined,
} from "@mui/icons-material";
import { Box, Typography } from "@mui/material";
import { Link, NavLink, useLocation } from "react-router-dom";
import ThemeToggle from "../../app/layout/ThemeToggle";
import UserMenu from "../../app/layout/UserMenu";
import { useUserInfoQuery } from "../account/accountApi";
import { useFetchAttentionQuery } from "./adminApi";

const insights = [
  { label: "Overview", to: "/admin", icon: InsertChartOutlined },
  { label: "Product sales", to: "/admin/sales", icon: SellOutlined },
  { label: "Customers", to: "/admin/customers", icon: GroupOutlined },
];

const linkStyles = {
  display: "flex",
  alignItems: "center",
  gap: 1.5,
  minHeight: 46,
  px: 1.75,
  borderRadius: 2.5,
  color: "#c3d2ea",
  fontWeight: 600,
  textDecoration: "none",
  transition: "background-color .2s, color .2s",
  "&:hover": { bgcolor: "rgb(255 255 255 / .08)", color: "#fff" },
  "&.active": {
    bgcolor: "var(--jacket)",
    color: "var(--night)",
    fontWeight: 800,
  },
};

type Props = {
  onNavigate?: () => void;
};

export default function AdminNav({ onNavigate }: Props) {
  const { pathname, search } = useLocation();
  const { data: user } = useUserInfoQuery();
  const { data: attention } = useFetchAttentionQuery();
  const toShip = attention?.toShip ?? 0;
  const soldOut = attention?.outOfStock ?? 0;

  // The chosen period stays the same on all pages that use one
  const period = insights.some((x) => x.to === pathname) ? search : "";

  const groups = [
    {
      title: "Insights",
      links: insights.map((x) => ({
        ...x,
        search: period,
        count: 0,
        countLabel: "",
      })),
    },
    {
      title: "Manage",
      links: [
        {
          label: "Orders",
          to: "/admin/orders",
          icon: LocalShippingOutlined,
          search: "",
          count: toShip,
          countLabel: `${toShip} to ship`,
        },
        {
          label: "Products",
          to: "/admin/products",
          icon: Inventory2Outlined,
          search: "",
          count: soldOut,
          countLabel: `${soldOut} out of stock`,
        },
        {
          label: "Reorder",
          to: "/admin/reorder",
          icon: AddShoppingCart,
          search: "",
          count: 0,
          countLabel: "",
        },
        {
          label: "Home page",
          to: "/admin/home",
          icon: HomeOutlined,
          search: "",
          count: 0,
          countLabel: "",
        },
      ],
    },
  ];

  return (
    <Box
      sx={{
        position: "relative",
        isolation: "isolate",
        display: "flex",
        flexDirection: "column",
        minHeight: "100%",
        px: 2,
        pt: 3.5,
        pb: 2,
        color: "#fff",
        bgcolor: "var(--night)",
        // The mountain of the home page, far away in the dark
        "&::before": {
          content: '""',
          position: "absolute",
          zIndex: -1,
          inset: "auto 0 0",
          height: "46%",
          opacity: 0.2,
          background: "url(/images/slope.webp) 60% 100% / cover",
          maskImage: "linear-gradient(transparent, #000 85%)",
        },
      }}
    >
      <Box
        component={Link}
        to="/admin"
        onClick={onNavigate}
        sx={{
          px: 1.75,
          color: "inherit",
          textDecoration: "none",
          fontSize: "1.45rem",
          fontWeight: 900,
          fontStretch: "125%",
          letterSpacing: "-0.04em",
          lineHeight: 1.1,
        }}
      >
        Re-Store
        <Box
          component="span"
          sx={{
            display: "block",
            mt: 0.25,
            color: "var(--jacket)",
            fontSize: ".95rem",
            fontWeight: 600,
            fontStretch: "100%",
            letterSpacing: 0,
          }}
        >
          Admin
        </Box>
      </Box>

      <Box
        component="nav"
        aria-label="Admin"
        sx={{ flexGrow: 1 }}
      >
        {groups.map(({ title, links }) => (
          <Box
            key={title}
            sx={{ mt: 4 }}
          >
            <Typography
              variant="body2"
              sx={{ px: 1.75, mb: 1, color: "#93a9cc" }}
            >
              {title}
            </Typography>
            <Box
              component="ul"
              sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5 }}
            >
              {links.map(
                ({ label, to, icon: Icon, search, count, countLabel }) => (
                  <li key={to}>
                    <Box
                      component={NavLink}
                      to={{ pathname: to, search }}
                      end={to === "/admin"}
                      onClick={onNavigate}
                      sx={linkStyles}
                    >
                      <Icon fontSize="small" />
                      <Box sx={{ flexGrow: 1 }}>{label}</Box>
                      {count > 0 && (
                        <Box
                          component="span"
                          role="img"
                          aria-label={countLabel}
                          title={countLabel}
                          sx={{
                            minWidth: 24,
                            px: 0.75,
                            borderRadius: 999,
                            textAlign: "center",
                            fontSize: ".82rem",
                            fontWeight: 700,
                            lineHeight: "24px",
                            color: "#fff",
                            bgcolor: "#2a4674",
                            ".active > &": { bgcolor: "var(--night)" },
                          }}
                        >
                          {count}
                        </Box>
                      )}
                    </Box>
                  </li>
                ),
              )}
            </Box>
          </Box>
        ))}
      </Box>

      <Box
        component={Link}
        to="/"
        sx={{ ...linkStyles, mt: 4 }}
      >
        <StorefrontOutlined fontSize="small" />
        View shop
      </Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.5,
          mt: 1,
          pt: 1.5,
          pl: 0.5,
          borderTop: "1px solid rgb(255 255 255 / .18)",
        }}
      >
        {user && <UserMenu user={user} />}
        <Typography
          variant="body2"
          noWrap
          title={user?.email}
          sx={{ flexGrow: 1 }}
        >
          {user?.email}
        </Typography>
        <ThemeToggle />
      </Box>
    </Box>
  );
}
