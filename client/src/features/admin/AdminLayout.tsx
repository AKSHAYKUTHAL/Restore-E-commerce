import { Close, Menu as MenuIcon, Search } from "@mui/icons-material";
import { Box, Drawer, IconButton } from "@mui/material";
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import LoadingBar from "../../app/layout/LoadingBar";
import NotificationBell from "../notifications/NotificationBell";
import AdminNav from "./AdminNav";
import QuickSearch from "./search/QuickSearch";

const NAV_WIDTH = 240;
const SMALL_NAV_WIDTH = 76;
const SMALL_NAV = "smallAdminMenu";

/** The admin area has its own frame, without the menu and footer of the shop. */
export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isSmall, setIsSmall] = useState(
    () => localStorage.getItem(SMALL_NAV) === "true",
  );

  const resize = () => {
    localStorage.setItem(SMALL_NAV, String(!isSmall));
    setIsSmall(!isSmall);
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k")
        return;
      // Otherwise the browser goes to its address bar
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <Box sx={{ display: { lg: "flex" } }}>
      <LoadingBar
        sx={{ position: "fixed", inset: "0 0 auto", zIndex: "tooltip" }}
      />

      <Box
        sx={{
          display: { xs: "none", lg: "block" },
          flexShrink: 0,
          position: "sticky",
          top: 0,
          width: isSmall ? SMALL_NAV_WIDTH : NAV_WIDTH,
          height: "100vh",
          overflowY: "auto",
          bgcolor: "var(--night)",
        }}
      >
        <AdminNav
          isSmall={isSmall}
          onResize={resize}
          onSearch={() => setSearchOpen(true)}
        />
      </Box>

      <Box
        sx={{
          display: { xs: "flex", lg: "none" },
          alignItems: "center",
          gap: 1,
          position: "sticky",
          top: 0,
          zIndex: "appBar",
          height: 60,
          px: "calc(var(--gutter) - 8px)",
          color: "#fff",
          bgcolor: "var(--night)",
        }}
      >
        <IconButton
          color="inherit"
          aria-label="Open admin menu"
          onClick={() => setMenuOpen(true)}
        >
          <MenuIcon />
        </IconButton>
        <Box
          sx={{
            fontSize: "1.2rem",
            fontWeight: 900,
            fontStretch: "125%",
            letterSpacing: "-0.04em",
          }}
        >
          Re-Store{" "}
          <Box
            component="span"
            sx={{
              color: "var(--jacket)",
              fontSize: "1rem",
              fontWeight: 600,
              fontStretch: "100%",
              letterSpacing: 0,
            }}
          >
            Admin
          </Box>
        </Box>
        <IconButton
          color="inherit"
          aria-label="Search everything"
          onClick={() => setSearchOpen(true)}
          sx={{ ml: "auto" }}
        >
          <Search />
        </IconButton>
        <NotificationBell allLink="/admin/notifications" />
      </Box>
      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        slotProps={{
          paper: { sx: { width: NAV_WIDTH + 32, bgcolor: "var(--night)" } },
        }}
      >
        <IconButton
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          sx={{
            position: "absolute",
            zIndex: 1,
            top: 24,
            right: 12,
            color: "#fff",
          }}
        >
          <Close />
        </IconButton>
        <AdminNav
          onNavigate={() => setMenuOpen(false)}
          onSearch={() => {
            setMenuOpen(false);
            setSearchOpen(true);
          }}
        />
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          // Lets wide tables scroll or shorten instead of widening the page
          minWidth: 0,
          minHeight: "100vh",
          px: { xs: "var(--gutter)", lg: 4 },
          pt: { xs: 2.5, lg: 3.5 },
          pb: 8,
        }}
      >
        <Box sx={{ maxWidth: 1440, mx: "auto" }}>
          <Outlet />
        </Box>
      </Box>
      {searchOpen && <QuickSearch onClose={() => setSearchOpen(false)} />}
    </Box>
  );
}
