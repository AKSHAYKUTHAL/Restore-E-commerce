import { Close, Menu as MenuIcon } from "@mui/icons-material";
import { Box, Drawer, IconButton } from "@mui/material";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import LoadingBar from "../../app/layout/LoadingBar";
import AdminNav from "./AdminNav";

const NAV_WIDTH = 256;

/** The admin area has its own frame, without the menu and footer of the shop. */
export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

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
          width: NAV_WIDTH,
          height: "100vh",
          overflowY: "auto",
          bgcolor: "var(--night)",
        }}
      >
        <AdminNav />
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
          sx={{ position: "absolute", zIndex: 1, top: 24, right: 12, color: "#fff" }}
        >
          <Close />
        </IconButton>
        <AdminNav onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          // Lets wide tables scroll or shorten instead of widening the page
          minWidth: 0,
          minHeight: "100vh",
          px: { xs: "var(--gutter)", lg: 5 },
          pt: { xs: 3.5, lg: 5 },
          pb: 8,
        }}
      >
        <Box sx={{ maxWidth: 1440, mx: "auto" }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
