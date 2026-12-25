import {
  AddShoppingCart,
  AssignmentReturnOutlined,
  GroupOutlined,
  HomeOutlined,
  InsertChartOutlined,
  Inventory2Outlined,
  KeyboardDoubleArrowLeft,
  KeyboardDoubleArrowRight,
  LocalOfferOutlined,
  LocalShippingOutlined,
  MailOutline,
  RateReviewOutlined,
  Search,
  SellOutlined,
  StorefrontOutlined,
} from "@mui/icons-material";
import { Box, ButtonBase, Tooltip, Typography } from "@mui/material";
import { Link, NavLink, useLocation } from "react-router-dom";
import ThemeToggle from "../../app/layout/ThemeToggle";
import UserMenu from "../../app/layout/UserMenu";
import { useUserInfoQuery } from "../account/accountApi";
import NotificationBell from "../notifications/NotificationBell";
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
  minHeight: 42,
  px: 1.75,
  borderRadius: 2.5,
  color: "#c3d2ea",
  fontWeight: 600,
  whiteSpace: "nowrap",
  textDecoration: "none",
  transition: "background-color .2s, color .2s",
  "&:hover": { bgcolor: "rgb(255 255 255 / .08)", color: "#fff" },
  "&.active": {
    bgcolor: "rgb(255 255 255 / .12)",
    color: "#fff",
    fontWeight: 700,
    "& svg": { color: "var(--jacket)" },
  },
};

type Props = {
  // Only icons, with the names as tooltips
  isSmall?: boolean;
  // Without it, the menu can't change its width
  onResize?: () => void;
  onNavigate?: () => void;
  onSearch: () => void;
};

export default function AdminNav({
  isSmall = false,
  onResize,
  onNavigate,
  onSearch,
}: Props) {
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
          label: "Returns",
          to: "/admin/returns",
          icon: AssignmentReturnOutlined,
          search: "",
          count: 0,
          countLabel: "",
        },
        {
          label: "Discount codes",
          to: "/admin/discounts",
          icon: LocalOfferOutlined,
          search: "",
          count: 0,
          countLabel: "",
        },
        {
          label: "Reviews",
          to: "/admin/reviews",
          icon: RateReviewOutlined,
          search: "",
          count: 0,
          countLabel: "",
        },
        {
          label: "Emails",
          to: "/admin/emails",
          icon: MailOutline,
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
        px: isSmall ? 1.25 : 2,
        pt: 3,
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
          px: isSmall ? 0 : 1.75,
          color: "inherit",
          textAlign: isSmall ? "center" : undefined,
          textDecoration: "none",
          fontSize: isSmall ? "1.2rem" : "1.45rem",
          fontWeight: 900,
          fontStretch: "125%",
          letterSpacing: "-0.04em",
          lineHeight: 1.1,
        }}
      >
        {isSmall ? "R-S" : "Re-Store"}
        <Box
          component="span"
          sx={{
            display: "block",
            mt: 0.25,
            color: "var(--jacket)",
            fontSize: isSmall ? ".8rem" : ".95rem",
            fontWeight: 600,
            fontStretch: "100%",
            letterSpacing: 0,
          }}
        >
          Admin
        </Box>
      </Box>

      <Tooltip
        title={isSmall ? "Search (Ctrl K)" : ""}
        placement="right"
      >
        <ButtonBase
          aria-label="Search everything"
          onClick={onSearch}
          sx={{
            justifyContent: isSmall ? "center" : "flex-start",
            gap: 1.5,
            mt: 3,
            px: isSmall ? 0 : 1.75,
            minHeight: 40,
            borderRadius: 2.5,
            border: "1px solid rgb(255 255 255 / .22)",
            color: "#c3d2ea",
            font: "inherit",
            "&:hover": { color: "#fff", bgcolor: "rgb(255 255 255 / .08)" },
          }}
        >
          <Search fontSize="small" />
          {!isSmall && (
            <>
              <Box sx={{ flexGrow: 1, textAlign: "left" }}>Search</Box>
              <Box sx={{ fontSize: ".8rem", opacity: 0.8 }}>Ctrl K</Box>
            </>
          )}
        </ButtonBase>
      </Tooltip>

      <Box
        component="nav"
        aria-label="Admin"
        sx={{ flexGrow: 1 }}
      >
        {groups.map(({ title, links }) => (
          <Box
            key={title}
            sx={{ mt: 3 }}
          >
            <Typography
              variant="body2"
              sx={{
                px: isSmall ? 0 : 1.75,
                mb: 1,
                color: "#93a9cc",
                fontSize: isSmall ? ".72rem" : undefined,
                textAlign: isSmall ? "center" : undefined,
              }}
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
                    <Tooltip
                      title={isSmall ? label : ""}
                      placement="right"
                    >
                      <Box
                        component={NavLink}
                        to={{ pathname: to, search }}
                        end={to === "/admin"}
                        onClick={onNavigate}
                        aria-label={isSmall ? label : undefined}
                        sx={{
                          ...linkStyles,
                          position: "relative",
                          ...(isSmall && { justifyContent: "center", px: 0 }),
                        }}
                      >
                        <Icon fontSize="small" />
                        {!isSmall && <Box sx={{ flexGrow: 1 }}>{label}</Box>}
                        {isSmall && count > 0 && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: 8,
                              right: 12,
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              bgcolor: "var(--jacket)",
                            }}
                          />
                        )}
                        {!isSmall && count > 0 && (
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
                            }}
                          >
                            {count}
                          </Box>
                        )}
                      </Box>
                    </Tooltip>
                  </li>
                ),
              )}
            </Box>
          </Box>
        ))}
      </Box>

      <Tooltip
        title={isSmall ? "View shop" : ""}
        placement="right"
      >
        <Box
          component={Link}
          to="/"
          aria-label="View shop"
          sx={{
            ...linkStyles,
            mt: 4,
            ...(isSmall && { justifyContent: "center", px: 0 }),
          }}
        >
          <StorefrontOutlined fontSize="small" />
          {!isSmall && "View shop"}
        </Box>
      </Tooltip>
      {onResize && (
        <Tooltip
          title={isSmall ? "Show the names" : ""}
          placement="right"
        >
          <ButtonBase
            aria-label={isSmall ? "Widen the menu" : "Shrink the menu"}
            onClick={onResize}
            sx={{
              ...linkStyles,
              font: "inherit",
              fontWeight: 600,
              justifyContent: isSmall ? "center" : "flex-start",
              ...(isSmall && { px: 0 }),
            }}
          >
            {isSmall ? (
              <KeyboardDoubleArrowRight fontSize="small" />
            ) : (
              <>
                <KeyboardDoubleArrowLeft fontSize="small" />
                Shrink menu
              </>
            )}
          </ButtonBase>
        </Tooltip>
      )}
      <Box
        sx={{
          display: "flex",
          flexDirection: isSmall ? "column" : "row",
          alignItems: "center",
          gap: 0.5,
          mt: 1,
          pt: 1.5,
          pl: isSmall ? 0 : 0.5,
          borderTop: "1px solid rgb(255 255 255 / .18)",
        }}
      >
        {user && <UserMenu user={user} />}
        {isSmall && (
          <NotificationBell
            allLink="/admin/notifications"
            isBeside
          />
        )}
        {!isSmall && (
          <Typography
            variant="body2"
            noWrap
            title={user?.email}
            sx={{ flexGrow: 1 }}
          >
            {user?.email}
          </Typography>
        )}
        {!isSmall && (
          <NotificationBell
            allLink="/admin/notifications"
            isBeside
          />
        )}
        <ThemeToggle />
      </Box>
    </Box>
  );
}
