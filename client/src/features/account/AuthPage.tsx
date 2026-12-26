import { Check } from "@mui/icons-material";
import { Alert, Box, Tab, Tabs, Typography } from "@mui/material";
import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import GoogleButton from "./GoogleButton";
import type { AuthEmail } from "./useAuthEmail";

const reasons = [
  "Follow your orders from payment to delivery",
  "Check out faster with a saved address",
  "Find all your past orders in one place",
];

const tabs = [
  { label: "Sign in", to: "/login" },
  { label: "Create account", to: "/register" },
];

/** Signing in and registering, next to a photo with reasons to do so. */
export default function AuthPage() {
  const { pathname, state } = useLocation();
  const [email, setEmail] = useState("");
  const isRegister = pathname.toLowerCase().startsWith("/register");

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { md: "1.1fr 1fr" },
        minHeight: { md: "min(720px, 78vh)" },
        overflow: "hidden",
        borderRadius: 4,
        bgcolor: "background.paper",
      }}
    >
      <Box
        sx={{
          position: "relative",
          display: "flex",
          alignItems: "flex-end",
          minHeight: 170,
          p: { xs: 2.5, md: 5 },
          color: "#fff",
          // Dark at the bottom, where the text is
          background:
            "linear-gradient(transparent 30%, rgb(7 22 49 / .88)), url(/images/air.webp) 36% 55% / cover",
        }}
      >
        <div>
          <Typography
            variant="h3"
            component="p"
          >
            Ready when the snow is
          </Typography>
          <Box
            component="ul"
            sx={{
              display: { xs: "none", md: "grid" },
              gap: 1,
              listStyle: "none",
              m: 0,
              mt: 2.5,
              p: 0,
              fontSize: "1.05rem",
            }}
          >
            {reasons.map((reason) => (
              <Box
                key={reason}
                component="li"
                sx={{ display: "flex", gap: 1.25 }}
              >
                <Check sx={{ color: "var(--jacket)" }} />
                {reason}
              </Box>
            ))}
          </Box>
        </div>
      </Box>

      <Box
        sx={{
          width: "100%",
          maxWidth: 500,
          mx: "auto",
          px: { xs: 2.5, sm: 5 },
          py: { xs: 3, md: 5 },
        }}
      >
        <Typography
          variant="h4"
          component="h1"
        >
          {isRegister ? "Create your account" : "Welcome back"}
        </Typography>
        <Tabs
          aria-label="Sign in or create an account"
          value={isRegister ? "/register" : "/login"}
          sx={{
            mt: 1.5,
            mb: 3.5,
            borderBottom: 1,
            borderColor: "divider",
            "& .MuiTabs-indicator": { height: 3, bgcolor: "var(--jacket)" },
            "& .MuiTab-root": {
              px: 0,
              mr: 3.5,
              minWidth: 0,
              fontSize: "1rem",
              fontWeight: 700,
              textTransform: "none",
            },
            "& .Mui-selected": { color: "text.primary !important" },
          }}
        >
          {tabs.map(({ label, to }) => (
            <Tab
              key={to}
              component={Link}
              label={label}
              value={to}
              to={to}
              replace
              // Where they were going, such as checkout
              state={state}
            />
          ))}
        </Tabs>

        {state?.from && (
          <Alert
            severity="info"
            sx={{ mb: 3 }}
          >
            {state.signedOut
              ? "You've been signed out. Sign in to continue."
              : "Sign in or create an account to continue."}
          </Alert>
        )}
        <GoogleButton />
        <Outlet context={{ email, setEmail } satisfies AuthEmail} />
      </Box>
    </Box>
  );
}
