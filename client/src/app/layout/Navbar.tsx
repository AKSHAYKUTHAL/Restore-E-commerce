import {
  Close,
  FavoriteBorder,
  Menu as MenuIcon,
  Search,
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
  Skeleton,
  Stack,
  Toolbar,
  useScrollTrigger,
} from "@mui/material";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../../features/account/accountApi";
import { useFetchCartQuery } from "../../features/cart/cartApi";
import { useFetchCategoriesQuery } from "../../features/catalog/catalogApi";
import NotificationBell from "../../features/notifications/NotificationBell";
import { useOpenCategory } from "../../lib/hooks/useOpenCategory";
import { useAppDispatch, useAppSelector } from "../store/store";
import LoadingBar from "./LoadingBar";
import ShopNav from "./ShopNav";
import ShopSearch from "./ShopSearch";
import ThemeToggle from "./ThemeToggle";
import { setCartOpen } from "./uiSlice";
import UserMenu from "./UserMenu";

const badgeStyles = {
  "& .MuiBadge-badge": {
    bgcolor: "var(--jacket)",
    color: "var(--night)",
    fontWeight: 800,
  },
};

export default function Navbar() {
  const { data: user, isLoading: checkingUser } = useUserInfoQuery();
  const { data: cart } = useFetchCartQuery();
  const { data: categories = [] } = useFetchCategoriesQuery();
  const dispatch = useAppDispatch();
  const openCategory = useOpenCategory();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const favouriteCount = useAppSelector((state) => state.ui.favourites.length);
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 40 });

  const shopLinks = [
    { title: "Shop all", type: undefined },
    ...categories.map(({ name }) => ({ title: name, type: name })),
  ];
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
            whiteSpace: "nowrap",
            mr: { md: 4 },
          }}
        >
          Re-Store
        </Box>

        <ShopNav
          links={shopLinks}
          onOpen={openCategory}
        />
        {/* On phones, where the links are in the menu */}
        <Box sx={{ flexGrow: 1, display: { md: "none" } }} />

        <IconButton
          color="inherit"
          aria-label="Search"
          onClick={() => setSearchOpen(true)}
        >
          <Search />
        </IconButton>
        <IconButton
          color="inherit"
          component={Link}
          to="/favourites"
          aria-label={`Favourites, ${favouriteCount} products`}
          sx={{ display: { xs: "none", sm: "inline-flex" } }}
        >
          <Badge
            badgeContent={favouriteCount}
            sx={badgeStyles}
          >
            <FavoriteBorder />
          </Badge>
        </IconButton>
        {/* Phones have it in the menu */}
        <Box sx={{ display: { xs: "none", sm: "block" } }}>
          <ThemeToggle />
        </Box>

        {/* Until we know, show neither: "Sign in" would be wrong for most */}
        {checkingUser ? (
          <Skeleton
            variant="circular"
            width={24}
            height={24}
            sx={{ m: 1 }}
          />
        ) : user ? (
          <>
            <NotificationBell allLink="/notifications" />
            <UserMenu user={user} />
          </>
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
            sx={badgeStyles}
          >
            <ShoppingBagOutlined />
          </Badge>
        </IconButton>
      </Toolbar>

      <LoadingBar sx={{ position: "absolute", inset: "auto 0 0" }} />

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
                overflowWrap: "anywhere",
                py: 1.5,
              }}
            >
              {title}
            </Box>
          ))}
          <Box
            component={Link}
            to="/favourites"
            onClick={() => setMenuOpen(false)}
            sx={{
              mt: 3,
              color: "text.secondary",
              textDecoration: "none",
              typography: "h5",
            }}
          >
            Your favourites
          </Box>
          <Box sx={{ display: { sm: "none" }, mt: 2, ml: -1 }}>
            <ThemeToggle />
          </Box>
        </Stack>
      </Drawer>
      {searchOpen && <ShopSearch onClose={() => setSearchOpen(false)} />}
    </AppBar>
  );
}
