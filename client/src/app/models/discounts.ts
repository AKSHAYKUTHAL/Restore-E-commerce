export type DiscountStatus = "Active" | "Off" | "Expired" | "UsedUp";

/** A voucher code from Stripe, with what the shop counted of its use. */
export interface DiscountCode {
  id: string;
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  minimumAmount: number | null;
  expiresAt: string | null;
  maxUses: number | null;
  firstOrderOnly: boolean;
  isActive: boolean;
  status: DiscountStatus;
  // Paid orders
  uses: number;
  discountGiven: number;
  created: string;
}

/** Either a percentage or an amount in cents. */
export interface CreateDiscount {
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  minimumAmount: number | null;
  expiresAt: string | null;
  maxUses: number | null;
  firstOrderOnly: boolean;
}

export const describeSaving = (x: {
  percentOff?: number | null;
  amountOff?: number | null;
}) =>
  x.percentOff
    ? `${x.percentOff}% off`
    : `$${((x.amountOff ?? 0) / 100).toFixed(2)} off`;
