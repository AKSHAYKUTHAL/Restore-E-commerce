import { Alert, Box, Button, Divider, SvgIcon } from "@mui/material";
import type { Location } from "react-router-dom";
import { useLocation, useSearchParams } from "react-router-dom";
import { useGoogleAvailableQuery } from "./accountApi";

// What the API sends back in ?google= when signing in with Google didn't work
const problems: Record<string, string> = {
  cancelled: "Signing in with Google was cancelled.",
  unconfirmed:
    "Google hasn't confirmed the email of that account, so we can't use it to sign you in.",
  locked: "Too many tries. Please wait 5 minutes and try again.",
  unavailable: "Signing in with Google isn't available right now.",
  failed: "Signing in with Google didn't work. Please try again.",
};

// Google's "G", in its own colours, as Google asks
function GoogleLogo() {
  return (
    <SvgIcon viewBox="0 0 48 48">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </SvgIcon>
  );
}

/**
 * "Continue with Google", above the form. It goes to Google and back, then to where the
 * customer was going. Hidden while the shop has no Google keys.
 */
export default function GoogleButton() {
  const { data: isAvailable } = useGoogleAvailableQuery();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const problem = searchParams.get("google");

  const from = (state as { from?: Location } | null)?.from;
  const returnUrl = from
    ? `${from.pathname}${from.search}${from.hash}`
    : "/catalog";
  const href = `${import.meta.env.VITE_API_URL}/account/google?returnUrl=${encodeURIComponent(returnUrl)}`;

  return (
    <>
      {problem && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
        >
          {problems[problem] ?? problems.failed}
        </Alert>
      )}
      {isAvailable && (
        <Box sx={{ mb: 2.5 }}>
          <Button
            href={href}
            variant="outlined"
            color="inherit"
            size="large"
            fullWidth
            startIcon={<GoogleLogo />}
            sx={{ borderColor: "divider", fontWeight: 600 }}
          >
            Continue with Google
          </Button>
          <Divider sx={{ mt: 2.5, color: "text.secondary", fontSize: ".9rem" }}>
            or with your email
          </Divider>
        </Box>
      )}
    </>
  );
}
