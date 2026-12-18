import { getErrorMessage } from "./getErrorMessage";

export type Problem = {
  message: string;
  // Where the customer can sort it out
  link?: { label: string; to: string; state?: unknown };
};

/** Turns an error into something the customer can act on. */
export function toProblem(error: unknown, fallback: string): Problem {
  const signedOut =
    !!error &&
    typeof error === "object" &&
    "status" in error &&
    error.status === 401;

  if (signedOut)
    return {
      message: "You've been signed out. Sign in to finish your order.",
      // The sign-in page returns here afterwards
      link: { label: "Sign in", to: "/login", state: { from: "/checkout" } },
    };

  return { message: getErrorMessage(error, fallback) };
}

export const alreadyPaid = (orderId?: number | null): Problem => ({
  message: "You've already paid for this order.",
  link: orderId
    ? { label: "View order", to: `/orders/${orderId}` }
    : { label: "My orders", to: "/orders" },
});

export const voucherRemoved = (code: string) =>
  `Voucher ${code} is no longer valid and was removed. Please check the new total.`;
