import { Box, Container, CssBaseline, ThemeProvider } from "@mui/material";
import { useMemo } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../../features/account/accountApi";
import CartDrawer from "../../features/cart/CartDrawer";
import LiveNotifications from "../../features/notifications/LiveNotifications";
import { useAppSelector } from "../store/store";
import Footer from "./Footer";
import Navbar from "./Navbar";
import { createAppTheme } from "./theme";

function App() {
  const { darkMode } = useAppSelector((state) => state.ui);
  const { data: user } = useUserInfoQuery();
  const { pathname } = useLocation();
  const isAdmin = /^\/admin(\/|$)/i.test(pathname);
  const theme = useMemo(() => createAppTheme(darkMode), [darkMode]);

  return (
    <ThemeProvider theme={theme}>
      <ScrollRestoration
        getKey={({ key, pathname }) => (key === "default" ? pathname : key)}
      />
      <CssBaseline />
      {/* A new one for each user, so nothing of the last one stays */}
      {user && <LiveNotifications key={user.email} />}
      {isAdmin ? (
        <Outlet />
      ) : (
        <>
          <Navbar />
          <CartDrawer />
          <Box
            component="main"
            sx={{ minHeight: "100vh" }}
          >
            {pathname === "/" ? (
              <Outlet />
            ) : (
              <Container
                maxWidth={false}
                sx={{
                  px: "var(--gutter) !important",
                  pt: { xs: 12, md: 15 },
                  pb: 10,
                }}
              >
                <Outlet />
              </Container>
            )}
          </Box>
          <Footer />
        </>
      )}
    </ThemeProvider>
  );
}

export default App;
