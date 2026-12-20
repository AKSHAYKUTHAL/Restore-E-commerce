/** The product list, showing only this product. */
export const findProduct = (name: string) =>
  `/admin/products?search=${encodeURIComponent(name)}`;

export const findOrders = (email: string) =>
  `/admin/orders?search=${encodeURIComponent(email)}`;

/** For names in lists, which would be noisy with all of them underlined. */
export const nameLink = {
  color: "inherit",
  fontWeight: 600,
  textDecoration: "none",
  "&:hover": { textDecoration: "underline" },
};

/** Tables that line up with the edges of their panel. */
export const panelTable = {
  fontVariantNumeric: "tabular-nums",
  "& td, & th": { borderColor: "divider", px: { xs: 1, sm: 2 } },
  "& td:first-of-type, & th:first-of-type": { pl: 0 },
  "& td:last-of-type, & th:last-of-type": { pr: 0 },
  "& tbody tr:last-child td": { border: 0 },
};
