import { useTheme } from "@mui/material";
import { loadStripe, type StripeElementsOptions } from "@stripe/stripe-js";
import { useMemo } from "react";

export const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PK);

/** Gives Stripe's own fields the colours and font of the shop. */
export function useStripeStyle() {
  const { palette } = useTheme();

  return useMemo(
    () =>
      ({
        fonts: [
          {
            cssSrc:
              "https://fonts.googleapis.com/css2?family=Archivo:wght@400..700",
          },
        ],
        appearance: {
          theme: palette.mode === "dark" ? "night" : "stripe",
          labels: "floating",
          variables: {
            fontFamily: "Archivo, system-ui, sans-serif",
            colorPrimary: palette.primary.main,
            colorBackground: palette.background.paper,
            colorText: palette.text.primary,
            colorTextSecondary: palette.text.secondary,
            colorDanger: palette.error.main,
            borderRadius: "8px",
          },
          rules: {
            ".Input": {
              border: `1px solid ${palette.divider}`,
              boxShadow: "none",
            },
          },
        },
      }) satisfies Pick<StripeElementsOptions, "fonts" | "appearance">,
    [palette],
  );
}
