import type { Item } from "../app/models/cart";

export const LOW_STOCK = 10;

/** Cart items that ask for more than is left, for example after someone else bought some. */
export const getShortItems = (items: Item[] = []) =>
  items.filter((item) => item.quantity > item.quantityInStock);

/** The stock problem of one cart item, if it has one. */
export function getShortage({ quantity, quantityInStock, isUnavailable }: Item) {
  if (isUnavailable) return "No longer available";
  if (quantity <= quantityInStock) return undefined;
  return quantityInStock <= 0
    ? "Out of stock"
    : `Only ${quantityInStock} left`;
}

/** The same problem as a full sentence, for when the item isn't next to it. */
export function describeShortage({ name, quantityInStock, isUnavailable }: Item) {
  if (isUnavailable) return `${name} is no longer available.`;
  return quantityInStock <= 0
    ? `${name} is out of stock.`
    : `We only have ${quantityInStock} of ${name}.`;
}

/**
 * How much is left, with the theme colour that goes with it. Admins can give a product its
 * own level, which shoppers don't notice.
 */
export function getStockStatus(stock: number, lowLevel = LOW_STOCK) {
  if (stock <= 0) return { label: "Out of stock", color: "error" } as const;
  if (stock <= lowLevel)
    return { label: `Only ${stock} left`, color: "warning" } as const;
  return { label: `${stock} in stock`, color: "success" } as const;
}

/** Explains why no more can be added to the cart, or null when more can be. */
export function getLimitMessage(stock: number, inCart: number) {
  if (inCart === 0 || inCart < stock) return null;
  if (stock <= 0)
    return "This is now out of stock. Please remove it from your cart.";
  if (inCart > stock)
    return `We only have ${stock} left. Please reduce your quantity.`;
  return stock === 1
    ? "You have the last one in your cart."
    : `You have all ${stock} we have left in your cart.`;
}

/** Confirms a save, and says so when sales in the meantime changed the result. */
export const describeSave = (name: string, wanted: number, saved: number) =>
  wanted === saved
    ? `${name} is saved`
    : `${name} is saved. Its stock is now ${saved}, because it changed while you were editing.`;
