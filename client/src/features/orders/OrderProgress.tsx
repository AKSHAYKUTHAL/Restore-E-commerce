import { Step, StepLabel, Stepper, Typography } from "@mui/material";
import { format } from "date-fns";
import type { IOrder } from "../../app/models/order";

type Props = {
  order: IOrder;
};

const showDate = (date: string | null) => date && format(date, "d MMM yyyy");

/** How far a paid order is. Other orders, such as refunded ones, have no next step. */
export default function OrderProgress({ order }: Props) {
  const { orderStatus, orderDate, shippedAt, deliveredAt } = order;
  const tracking = [order.carrier, order.trackingNumber]
    .filter(Boolean)
    .join(" ");

  const stepsDone = { PaymentReceived: 1, Shipped: 2, Delivered: 3 }[
    orderStatus
  ];
  if (!stepsDone) return null;

  const steps = [
    { label: "Paid", date: showDate(orderDate) },
    { label: "Shipped", date: showDate(shippedAt) },
    { label: "Delivered", date: showDate(deliveredAt) },
  ];

  return (
    <>
      <Stepper
        activeStep={stepsDone}
        alternativeLabel
        sx={{ mt: 4, mx: { xs: -2, sm: -4 } }}
      >
        {steps.map(({ label, date }) => (
          <Step key={label}>
            <StepLabel
              optional={
                date && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ textAlign: "center" }}
                  >
                    {date}
                  </Typography>
                )
              }
            >
              {label}
            </StepLabel>
          </Step>
        ))}
      </Stepper>
      {tracking && (
        <Typography sx={{ mt: 3, overflowWrap: "anywhere" }}>
          Tracking: <strong>{tracking}</strong>
        </Typography>
      )}
    </>
  );
}
