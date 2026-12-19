import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { IPaymentSummary, IShippingAddress } from "../app/models/order";

export function currencyFormat(amount: number) {
  return "$" + (amount / 100).toFixed(2);
}

/** The amount as people type it: 1999 becomes "19.99", and no amount becomes "". */
export const toDollars = (cents?: number | null) =>
  cents === null || cents === undefined ? "" : (cents / 100).toFixed(2);

export function filterEmptyValues(values: object) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) =>
        value !== "" &&
        value !== null &&
        value !== undefined &&
        value.length !== 0,
    ),
  );
}

export const formatAddressString = (address: IShippingAddress) =>
  [
    address.name,
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.postal_code,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");

export const formatPaymentString = (card: IPaymentSummary) => {
  const brand = card.brand.charAt(0).toUpperCase() + card.brand.slice(1);
  // Saved as a number, which drops leading zeros: 5 stands for 0005
  const last4 = String(card.last4).padStart(4, "0");
  return `${brand} ending ${last4}, expires ${card.exp_month}/${card.exp_year}`;
};

export function handleApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldNames: Path<T>[],
) {
  const apiError = (error as { message: string }) || {};

  if (apiError.message && typeof apiError.message === "string") {
    const errorArray = apiError.message.split(",");

    errorArray.forEach((e) => {
      const matchedField = fieldNames.find((fieldName) =>
        e.toLowerCase().includes(fieldName.toString().toLowerCase()),
      );

      if (matchedField) setError(matchedField, { message: e.trim() });
    });
  }
}
