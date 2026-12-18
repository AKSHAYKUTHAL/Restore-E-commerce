import {
  Alert,
  Button,
  Grid2,
  Skeleton,
  Typography,
  useTheme,
} from "@mui/material";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe, type StripeElementsOptions } from "@stripe/stripe-js";
import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  alreadyPaid,
  toProblem,
  voucherRemoved,
} from "../../lib/checkoutProblem";
import LoadError from "../../app/shared/components/LoadError";
import { useFetchAddressQuery } from "../account/accountApi";
import { useFetchCartQuery } from "../cart/cartApi";
import { useCreatePaymentIntentMutation } from "./CheckoutApi";
import CheckoutForm from "./CheckoutForm";
import CheckoutProblem from "./CheckoutProblem";
import CheckoutSummary from "./CheckoutSummary";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PK);

export default function CheckoutPage() {
  const { palette } = useTheme();
  const {
    data: cart,
    isLoading: cartLoading,
    isError: cartFailed,
    refetch: refetchCart,
  } = useFetchCartQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: savedAddress, isLoading: addressLoading } =
    useFetchAddressQuery();
  const [createPaymentIntent, { data: checkout, error }] =
    useCreatePaymentIntentMutation();

  const started = useRef(false);
  const hasItems = !!cart && cart.items.length > 0;

  useEffect(() => {
    if (!hasItems || started.current) return;
    started.current = true;
    createPaymentIntent();
  }, [hasItems, createPaymentIntent]);

  const clientSecret = checkout?.clientSecret;

  // Gives Stripe's own fields the colours and font of the shop
  const options = useMemo<StripeElementsOptions | undefined>(() => {
    if (!clientSecret) return undefined;

    return {
      clientSecret,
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
    };
  }, [clientSecret, palette]);

  if (cartFailed && !cart)
    return (
      <LoadError
        message="Your cart didn't load"
        onRetry={refetchCart}
      />
    );

  if (!cartLoading && !hasItems)
    return (
      <>
        <Typography
          variant="h2"
          component="h1"
        >
          Your cart is empty
        </Typography>
        <Button
          component={Link}
          to="/catalog"
          variant="contained"
          size="large"
          sx={{ mt: 4 }}
        >
          Shop the gear
        </Button>
      </>
    );

  const renderForm = () => {
    if (error)
      return (
        <CheckoutProblem
          problem={toProblem(error, "Checkout didn't load")}
          onRetry={() => createPaymentIntent()}
        />
      );

    if (checkout?.paidOrderId)
      return <CheckoutProblem problem={alreadyPaid(checkout.paidOrderId)} />;

    if (!options || addressLoading)
      return (
        <Skeleton
          variant="rounded"
          height={460}
          sx={{ borderRadius: 3 }}
        />
      );

    return (
      <>
        {checkout?.removedVoucher && (
          <Alert
            severity="warning"
            sx={{ mb: 2.5 }}
          >
            {voucherRemoved(checkout.removedVoucher)}
          </Alert>
        )}
        <Elements
          stripe={stripePromise}
          options={options}
        >
          <CheckoutForm savedAddress={savedAddress} />
        </Elements>
      </>
    );
  };

  return (
    <>
      <Typography
        variant="h2"
        component="h1"
        sx={{ mb: { xs: 3, md: 5 } }}
      >
        Checkout
      </Typography>
      <Grid2
        container
        spacing={{ xs: 2, md: 5 }}
      >
        {/* On phones the summary comes first, folded to one line */}
        <Grid2
          size={{ xs: 12, md: 5 }}
          order={{ md: 1 }}
        >
          <CheckoutSummary />
        </Grid2>
        <Grid2 size={{ xs: 12, md: 7 }}>{renderForm()}</Grid2>
      </Grid2>
    </>
  );
}
