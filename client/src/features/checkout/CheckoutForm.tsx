import { LockOutlined } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Paper,
  Typography,
} from "@mui/material";
import {
  AddressElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import type { ConfirmationToken } from "@stripe/stripe-js";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { setCartOpen } from "../../app/layout/uiSlice";
import type { Address } from "../../app/models/user";
import { useAppDispatch } from "../../app/store/store";
import { getErrorMessage } from "../../lib/getErrorMessage";
import { useCart } from "../../lib/hooks/useCart";
import { getShortItems } from "../../lib/stock";
import {
  currencyFormat,
  formatAddressString,
  formatPaymentString,
} from "../../lib/util";
import { useUpdateUserAddressMutation } from "../account/accountApi";
import { useFetchCartQuery } from "../cart/cartApi";
import { useCreateOrderMutation } from "../orders/orderApi";
import { useCreatePaymentIntentMutation } from "./CheckoutApi";
import CheckoutSection from "./CheckoutSection";

const DELIVERY = 0;
const PAYMENT = 1;
const CONFIRM = 2;

type Props = {
  savedAddress?: Address | null;
};

// Stays at the bottom of small screens, so it is always in reach
const actionStyles = {
  position: { xs: "sticky", sm: "static" },
  bottom: 0,
  zIndex: 1,
  bgcolor: "background.paper",
  pt: 2.5,
  pb: { xs: 1.5, sm: 0 },
};

export default function CheckoutForm({ savedAddress }: Props) {
  const elements = useElements();
  const stripe = useStripe();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { cart, total, clearCart } = useCart();
  const { refetch: refetchCart } = useFetchCartQuery();
  const shortItems = getShortItems(cart?.items);
  const [updateAddress] = useUpdateUserAddressMutation();
  const [refreshPayment] = useCreatePaymentIntentMutation();
  const [createOrder] = useCreateOrderMutation();

  const [activeStep, setActiveStep] = useState(DELIVERY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [addressComplete, setAddressComplete] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [saveAddress, setSaveAddress] = useState(false);
  const [address, setAddress] = useState<Address | null>(null);
  const [token, setToken] = useState<ConfirmationToken | null>(null);

  // Stripe only reads these once, so later changes must not reach it
  const [defaultAddress] = useState(() => {
    if (!savedAddress) return undefined;
    const { name, ...address } = savedAddress;
    return { name, address };
  });

  const card = token?.payment_method_preview.card;

  const goTo = (step: number) => {
    setError("");
    setActiveStep(step);
  };

  /** Runs one step, keeping the buttons locked and showing what went wrong. */
  const run = async (action: () => Promise<void>) => {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setError(
        getErrorMessage(error, "Something went wrong. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmAddress = async () => {
    const result = await elements?.getElement("address")?.getValue();
    if (!result?.complete) return;

    const { name, address } = result.value;
    setAddress({ ...address, name });
    if (saveAddress) await updateAddress({ ...address, name });
    setActiveStep(PAYMENT);
  };

  const confirmCard = async () => {
    if (!elements || !stripe) return;

    const { error: formError } = await elements.submit();
    if (formError) throw formError;

    const result = await stripe.createConfirmationToken({ elements });
    if (result.error) throw result.error;

    setToken(result.confirmationToken);
    setActiveStep(CONFIRM);
  };

  const pay = async () => {
    if (!stripe || !token || !address || !card) return;

    // The cart may have changed since this page opened, and so may the amount
    const { clientSecret } = await refreshPayment().unwrap();
    if (!clientSecret) throw new Error("Unable to process payment");

    // unwrap throws if the order was rejected, so the card is never charged without one
    const order = await createOrder({
      shippingAddress: address,
      paymentSummary: card,
    })
      .unwrap()
      .catch(async (error) => {
        // Reload the stock levels. If they are the problem, the alert below explains it
        const { data } = await refetchCart();
        if (getShortItems(data?.items).length > 0) return null;
        throw error;
      });
    if (!order) return;

    const { paymentIntent, error: paymentError } = await stripe.confirmPayment({
      clientSecret,
      redirect: "if_required",
      confirmParams: { confirmation_token: token.id },
    });

    if (paymentIntent?.status !== "succeeded") {
      // A confirmation token works once, so the card has to be entered again
      setToken(null);
      setActiveStep(PAYMENT);
      throw paymentError ?? new Error("The payment didn't go through");
    }

    await navigate("/checkout/success", { state: order, replace: true });
    clearCart();
  };

  const alerts = (
    <>
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
        >
          {error}
        </Alert>
      )}
      {shortItems.length > 0 && (
        <Alert
          severity="warning"
          sx={{ mb: 2.5 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => dispatch(setCartOpen(true))}
            >
              Edit cart
            </Button>
          }
        >
          {shortItems.map(({ productId, name, quantityInStock }) => (
            <div key={productId}>
              {quantityInStock <= 0
                ? `${name} is out of stock.`
                : `We only have ${quantityInStock} of ${name}.`}
            </div>
          ))}
        </Alert>
      )}
    </>
  );

  return (
    <Paper
      elevation={0}
      sx={{ px: { xs: 2, sm: 4 }, py: 1, borderRadius: 3 }}
    >
      <CheckoutSection
        step={DELIVERY}
        activeStep={activeStep}
        title="Delivery address"
        summary={address ? formatAddressString(address) : undefined}
        locked={busy}
        onChange={() => goTo(DELIVERY)}
      >
        {activeStep === DELIVERY && alerts}
        <AddressElement
          options={{ mode: "shipping", defaultValues: defaultAddress }}
          onChange={(event) => setAddressComplete(event.complete)}
        />
        <FormControlLabel
          sx={{ mt: 1 }}
          control={
            <Checkbox
              checked={saveAddress}
              onChange={(event) => setSaveAddress(event.target.checked)}
            />
          }
          label="Save as my default address"
        />
        <Box sx={actionStyles}>
          <Button
            variant="contained"
            size="large"
            fullWidth
            loading={busy}
            disabled={!addressComplete}
            onClick={() => run(confirmAddress)}
          >
            Continue to payment
          </Button>
        </Box>
      </CheckoutSection>

      <CheckoutSection
        step={PAYMENT}
        activeStep={activeStep}
        title="Payment"
        summary={card ? formatPaymentString(card) : undefined}
        locked={busy}
        onChange={() => goTo(PAYMENT)}
      >
        {activeStep === PAYMENT && alerts}
        <PaymentElement
          // Card only: Link would add its own email and phone fields
          options={{
            wallets: { applePay: "never", googlePay: "never", link: "never" },
          }}
          onChange={(event) => setPaymentComplete(event.complete)}
        />
        <Box sx={actionStyles}>
          <Button
            variant="contained"
            size="large"
            fullWidth
            loading={busy}
            disabled={!paymentComplete}
            onClick={() => run(confirmCard)}
          >
            Review and pay
          </Button>
        </Box>
      </CheckoutSection>

      <CheckoutSection
        step={CONFIRM}
        activeStep={activeStep}
        title="Confirm and pay"
        locked={busy}
      >
        {activeStep === CONFIRM && alerts}
        <Typography color="text.secondary">
          Check your address, card and order. Your card is charged when you
          press the button.
        </Typography>
        <Box sx={actionStyles}>
          <Button
            variant="contained"
            size="large"
            fullWidth
            loading={busy}
            loadingPosition="start"
            startIcon={<LockOutlined />}
            disabled={shortItems.length > 0}
            onClick={() => run(pay)}
          >
            Pay {currencyFormat(total)}
          </Button>
        </Box>
      </CheckoutSection>
    </Paper>
  );
}
