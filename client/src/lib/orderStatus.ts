type OrderStatus = {
  label: string;
  color: "success" | "warning" | "error";
  // What it means for the customer, when they need to know more
  explanation?: string;
};

// The names the API uses
const statuses: Record<string, OrderStatus> = {
  PaymentReceived: { label: "Paid", color: "success" },
  Pending: {
    label: "Awaiting payment",
    color: "warning",
    explanation:
      "We haven't received your payment yet. If you just paid, this can take a moment. Unpaid orders are cancelled after about 30 minutes.",
  },
  PaymentFailed: {
    label: "Payment failed",
    color: "error",
    explanation:
      "The payment didn't go through, so you haven't been charged and this order is cancelled.",
  },
  PaymentMismatch: {
    label: "Needs checking",
    color: "warning",
    explanation:
      "The amount we received doesn't match the total of this order, so it needs to be checked.",
  },
};

export const getOrderStatus = (status: string): OrderStatus =>
  statuses[status] ?? { label: status, color: "warning" };
