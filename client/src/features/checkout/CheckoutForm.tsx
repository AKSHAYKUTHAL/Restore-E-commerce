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
import type { IOrder } from "../../app/models/order";
import type { Address } from "../../app/models/user";
import { useAppDispatch } from "../../app/store/store";
import {
  alreadyPaid,
  toProblem,
  voucherRemoved,
  type Problem,
} from "../../lib/checkoutProblem";
import { useCart } from "../../lib/hooks/useCart";
import { describeShortage, getShortItems } from "../../lib/stock";
import {
  currencyFormat,
  formatAddressString,
  formatPaymentString,
} from "../../lib/util";
import { useUpdateUserAddressMutation } from "../account/accountApi";
import { useFetchCartQuery } from "../cart/cartApi";
import { useCreateOrderMutation } from "../orders/orderApi";
import { useCreatePaymentIntentMutation } from "./CheckoutApi";
import CheckoutProblem from "./CheckoutProblem";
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
  const [problem, setProblem] = useState<Problem | null>(null);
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
    setProblem(null);
    setActiveStep(step);
  };

  /** Runs one step, keeping the buttons locked and showing what went wrong. */
  const run = async (action: () => Promise<void>) => {
    setProblem(null);
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setProblem(toProblem(error, "Something went wrong. Please try again."));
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

  const finish = async (order: IOrder) => {
    await navigate("/checkout/success", { state: order, replace: true });
    clearCart();
  };

  const pay = async () => {
    if (!stripe || !token || !address || !card || !cart) return;

    const getStatus = async (clientSecret: string) =>
      (await stripe.retrievePaymentIntent(clientSecret)).paymentIntent?.status;

    // The cart may have changed since this page opened, and so may the amount
    const latest = await refreshPayment()
      .unwrap()
      .catch(async (error) => {
        // The cart is gone once it has been paid, for example in another tab
        const paid =
          !!cart.clientSecret &&
          (await getStatus(cart.clientSecret)) === "succeeded";
        if (paid) return null;
        throw error;
      });
    if (!latest || latest.paidOrderId)
      return setProblem(alreadyPaid(latest?.paidOrderId));

    const { clientSecret, items, removedVoucher } = latest;
    if (!clientSecret) throw new Error("Unable to process payment");
    if (removedVoucher) throw new Error(voucherRemoved(removedVoucher));
    // The alert below already explains these
    if (getShortItems(items).length > 0) return;

    // unwrap throws if the order was rejected, so the card is never charged without one
    const order = await createOrder({
      shippingAddress: address,
      paymentSummary: card,
      // As shown on the page. The API refuses the order if anything no longer matches
      expectedTotal: total,
      expectedItems: cart.items.map(({ productId, quantity, price }) => ({
        productId,
        quantity,
        price,
      })),
    })
      .unwrap()
      .catch(async (error) => {
        // Show the current prices and stock. The alert below explains stock problems
        const { data } = await refetchCart();
        if (getShortItems(data?.items).length > 0) return null;
        throw error;
      });
    if (!order) return;

    const { paymentIntent, error } = await stripe.confirmPayment({
      clientSecret,
      redirect: "if_required",
      confirmParams: { confirmation_token: token.id },
    });
    if (paymentIntent?.status === "succeeded") return finish(order);

    // The connection may have dropped after the card was charged, so ask Stripe
    const status = await getStatus(clientSecret);
    if (status === "succeeded") return finish(order);
    if (!status || status === "processing")
      return setProblem({
        message:
          "We couldn't confirm your payment. Check your orders before trying again.",
        link: { label: "My orders", to: "/orders" },
      });

    // A confirmation token works once, so the card has to be entered again
    setToken(null);
    setActiveStep(PAYMENT);
    throw error ?? new Error("The payment didn't go through");
  };

  const alerts = (
    <>
      {problem && <CheckoutProblem problem={problem} />}
      {shortItems.length > 0 && (
        <Alert
          severity="warning"
          sx={{ mb: 2.5 }}
          action={
            <Button
              color="inherit"
              size="small"
              disabled={busy}
              onClick={() => dispatch(setCartOpen(true))}
            >
              Edit cart
            </Button>
          }
        >
          {shortItems.map((item) => (
            <div key={item.productId}>{describeShortage(item)}</div>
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
