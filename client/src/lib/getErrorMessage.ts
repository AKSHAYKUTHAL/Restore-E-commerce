/** Finds the readable message in an API, Stripe or JavaScript error. */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== "object") return fallback;

  // The API sends plain text for most refusals, such as "Some items out of stock"
  if ("data" in error && typeof error.data === "string" && error.data)
    return error.data;
  if ("message" in error && typeof error.message === "string" && error.message)
    return error.message;

  return fallback;
}
