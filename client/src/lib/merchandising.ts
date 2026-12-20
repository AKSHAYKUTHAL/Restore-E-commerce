import type {
  IAdminProduct,
  ProductStatus,
  Sale,
} from "../app/models/admin";
import { showMoment } from "./dates";
import { currencyFormat } from "./util";

export const MAX_PHOTOS = 6;

/** Rounded, but a sale never shows as 0% or 100% off. */
export const getPercentOff = (price: number, originalPrice: number) =>
  Math.min(Math.max(Math.round(100 - (price / originalPrice) * 100), 1), 99);

/** The sale of a product that is on or still to come. */
export const getSale = (product: IAdminProduct): Sale | null =>
  product.salePrice === null
    ? null
    : {
        price: product.salePrice,
        start: product.saleStart,
        end: product.saleEnd,
      };

/** What customers pay for it right now. */
export const getCurrentPrice = ({ price, salePrice, isOnSale }: IAdminProduct) =>
  isOnSale && salePrice !== null ? salePrice : price;

export function describeSaleDates({ start, end }: Omit<Sale, "price">) {
  const from = start && `from ${showMoment(start)}`;
  const until = end && `until ${showMoment(end)}`;
  return [from, until].filter(Boolean).join(" ");
}

/** $80.00, 20% off, from 24 Dec 2026, 09:00 until 31 Dec 2026, 23:59 */
export function describeSale(sale: Sale | null, normalPrice: number) {
  if (!sale) return "no sale";
  const percent = `${getPercentOff(sale.price, normalPrice)}% off`;
  return [currencyFormat(sale.price), percent, describeSaleDates(sale)]
    .filter(Boolean)
    .join(", ");
}

export function describeStatus(
  status: ProductStatus,
  publishAt?: string | null,
) {
  if (status === "Draft") return "Draft";
  return status === "Scheduled" && publishAt
    ? `In the shop from ${showMoment(publishAt)}`
    : "In the shop";
}
