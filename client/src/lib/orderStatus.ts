type OrderStatus = {
  label: string;
  color: "success" | "info" | "warning" | "error";
  // The customer's payment came in, even if it was refunded later
  isPaid?: boolean;
  // What it means for the customer, when they need to know more
  explanation?: string;
  // The same for admins
  adminNote?: string;
};

// The names the API uses
const statuses: Record<string, OrderStatus> = {
  PaymentReceived: { label: "Paid", color: "success", isPaid: true },
  Shipped: { label: "Shipped", color: "info", isPaid: true },
  Delivered: { label: "Delivered", color: "success", isPaid: true },
  Pending: {
    label: "Awaiting payment",
    color: "warning",
    explanation:
      "We haven't received your payment yet. If you just paid, this can take a moment. Unpaid orders are cancelled after about 30 minutes.",
    adminNote:
      "The customer hasn't paid yet. Without a payment, this order is cancelled after about 30 minutes and its stock is released.",
  },
  PaymentFailed: {
    label: "Payment failed",
    color: "error",
    explanation:
      "The payment didn't go through, so you haven't been charged and this order is cancelled.",
    adminNote:
      "The payment failed or was never finished. The customer wasn't charged, and the stock is available again.",
  },
  PaymentMismatch: {
    label: "Needs checking",
    color: "warning",
    explanation:
      "The amount we received doesn't match the total of this order, so it needs to be checked.",
    adminNote:
      "The customer paid a different amount than this total. Look up the payment in Stripe, then refund or contact the customer.",
  },
  Refunded: {
    label: "Refunded",
    color: "info",
    isPaid: true,
    explanation:
      "We have refunded this order. It can take 5 to 10 days before the money is on your card.",
  },
};

export const orderStatuses = Object.keys(statuses);

export const getOrderStatus = (status: string): OrderStatus =>
  statuses[status] ?? { label: status, color: "warning" };
