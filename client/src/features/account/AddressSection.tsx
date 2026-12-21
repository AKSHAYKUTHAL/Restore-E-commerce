import { Box, Button, Skeleton } from "@mui/material";
import {
  AddressElement,
  Elements,
  useElements,
} from "@stripe/react-stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import type { Address } from "../../app/models/user";
import LoadError from "../../app/shared/components/LoadError";
import { stripePromise, useStripeStyle } from "../../lib/stripe";
import {
  useFetchAddressQuery,
  useUpdateUserAddressMutation,
} from "./accountApi";
import AccountSection from "./AccountSection";

/** The same address fields as at checkout, which know the rules of each country. */
export default function AddressSection() {
  const { data, isLoading, isError, refetch } = useFetchAddressQuery();
  const style = useStripeStyle();
  const options = useMemo<StripeElementsOptions>(
    // Nothing is paid here, but Stripe's fields need to know this
    () => ({ mode: "setup", currency: "usd", ...style }),
    [style],
  );

  const renderForm = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={320}
        />
      );

    if (isError)
      return (
        <LoadError
          message="Your address didn't load"
          onRetry={refetch}
        />
      );

    return (
      <Elements
        stripe={stripePromise}
        options={options}
      >
        <AddressForm saved={data} />
      </Elements>
    );
  };

  return (
    <AccountSection
      title="Delivery address"
      description="Filled in for you at checkout."
    >
      <Box sx={{ mt: 2.5 }}>{renderForm()}</Box>
    </AccountSection>
  );
}

function AddressForm({ saved }: { saved?: Address | null }) {
  const elements = useElements();
  const [updateAddress, { isLoading }] = useUpdateUserAddressMutation();
  const [isComplete, setIsComplete] = useState(false);
  // Stripe only reads these once, so later changes must not reach it
  const [defaultValues] = useState(() => {
    if (!saved) return undefined;
    const { name, ...address } = saved;
    return { name, address };
  });

  const handleSave = async () => {
    const result = await elements?.getElement("address")?.getValue();
    if (!result?.complete) return;

    try {
      const { name, address } = result.value;
      await updateAddress({ ...address, name }).unwrap();
      toast.success("Your address is saved");
    } catch {
      // The API's message is already shown
    }
  };

  return (
    <>
      <AddressElement
        options={{ mode: "shipping", defaultValues }}
        onChange={(event) => setIsComplete(event.complete)}
      />
      <Button
        variant="contained"
        loading={isLoading}
        disabled={!isComplete}
        onClick={handleSave}
        sx={{ mt: 2.5 }}
      >
        Save address
      </Button>
    </>
  );
}
