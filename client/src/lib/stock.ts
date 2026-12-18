const LOW_STOCK = 10;

/** How much is left, with the theme colour that goes with it. */
export function getStockStatus(stock: number) {
  if (stock <= 0) return { label: "Out of stock", color: "error" } as const;
  if (stock <= LOW_STOCK)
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
