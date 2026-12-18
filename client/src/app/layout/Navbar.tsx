import {
  Close,
  DarkModeOutlined,
  LightModeOutlined,
  Menu as MenuIcon,
  ShoppingBagOutlined,
} from "@mui/icons-material";
import {
  alpha,
  AppBar,
  Badge,
  Box,
  Button,
  Drawer,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Toolbar,
  useScrollTrigger,
} from "@mui/material";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../../features/account/accountApi";
import { useFetchCartQuery } from "../../features/cart/cartApi";
import { categories } from "../../lib/categories";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import { useAppDispatch, useAppSelector } from "../store/store";
import { setCartOpen, setDarkMode } from "./uiSlice";
import UserMenu from "./UserMenu";

const shopLinks = [
  { title: "Shop all", type: undefined },
  ...categories.map(({ name }) => ({ title: name, type: name })),
];

export default function Navbar() {
  const { data: user, isLoading: checkingUser } = useUserInfoQuery();
  const { data: cart } = useFetchCartQuery();
  const { pendingRequests, darkMode } = useAppSelector((state) => state.ui);
  const dispatch = useAppDispatch();
  const openCategory = useOpenCategory();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 40 });

  const overHero = pathname === "/" && !scrolled;
  const itemCount =
    cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={(theme) => ({
        color: overHero ? "#fff" : "text.primary",
        background: overHero
          ? "transparent"
          : alpha(theme.palette.background.default, 0.82),
        backdropFilter: overHero ? "none" : "blur(16px)",
        transition: "background-color .3s, color .3s",
      })}
    >
      <Toolbar sx={{ px: "var(--gutter) !important", gap: 1 }}>
        <IconButton
          color="inherit"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          sx={{ display: { md: "none" }, ml: -1 }}
        >
          <MenuIcon />
        </IconButton>

        <Box
          component={Link}
          to="/"
          viewTransition
          sx={{
            color: "inherit",
            textDecoration: "none",
            fontSize: "1.35rem",
            fontWeight: 900,
            fontStretch: "125%",
            letterSpacing: "-0.04em",
            mr: { md: 4 },
          }}
        >
          Re-Store
        </Box>

        <Box
          component="nav"
          aria-label="Shop"
          sx={{ display: { xs: "none", md: "flex" }, gap: 0.5 }}
        >
          {shopLinks.map(({ title, type }) => (
            <Button
              key={title}
              component={Link}
              to="/catalog"
              viewTransition
              color="inherit"
              onClick={() => openCategory(type)}
              sx={{ px: 1.75, fontWeight: 600 }}
            >
              {title}
            </Button>
          ))}
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        <IconButton
          color="inherit"
          aria-label={darkMode ? "Use light theme" : "Use dark theme"}
          onClick={() => dispatch(setDarkMode())}
        >
          {darkMode ? <LightModeOutlined /> : <DarkModeOutlined />}
        </IconButton>

        {/* Until we know, show neither: "Sign in" would be wrong for most */}
        {checkingUser ? (
          <Skeleton
            variant="circular"
            width={24}
            height={24}
            sx={{ m: 1 }}
          />
        ) : user ? (
          <UserMenu user={user} />
        ) : (
          <Button
            component={Link}
            to="/login"
            color="inherit"
            sx={{ px: 1.75, fontWeight: 600, whiteSpace: "nowrap" }}
          >
            Sign in
          </Button>
        )}

        <IconButton
          color="inherit"
          aria-label={`Open cart, ${itemCount} items`}
          onClick={() => dispatch(setCartOpen(true))}
          data-cart-target
        >
          <Badge
            badgeContent={itemCount}
            sx={{
              "& .MuiBadge-badge": {
                bgcolor: "var(--jacket)",
                color: "var(--night)",
                fontWeight: 800,
              },
            }}
          >
            <ShoppingBagOutlined />
          </Badge>
        </IconButton>
      </Toolbar>

      {pendingRequests > 0 && (
        <LinearProgress
          aria-label="Loading"
          sx={{
            position: "absolute",
            inset: "auto 0 0",
            height: 2,
            bgcolor: "transparent",
            "& .MuiLinearProgress-bar": { bgcolor: "var(--jacket)" },
          }}
        />
      )}

      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        slotProps={{ paper: { sx: { width: "100%", p: 2.5 } } }}
      >
        <IconButton
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          sx={{ alignSelf: "flex-start", ml: -1 }}
        >
          <Close />
        </IconButton>
        <Stack
          component="nav"
          aria-label="Shop"
          sx={{ mt: 4 }}
        >
          {shopLinks.map(({ title, type }) => (
            <Box
              key={title}
              component={Link}
              to="/catalog"
              onClick={() => {
                openCategory(type);
                setMenuOpen(false);
              }}
              sx={{
                color: "text.primary",
                textDecoration: "none",
                typography: "h3",
                py: 1.5,
              }}
            >
              {title}
            </Box>
          ))}
        </Stack>
      </Drawer>
    </AppBar>
  );
}
