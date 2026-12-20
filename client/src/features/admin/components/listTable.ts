/** Tables with rows that are close together, so more of them fit on a screen. */
export const listTable = {
  "& td, & th": { borderColor: "divider", px: { xs: 1, sm: 1.5 }, py: 1 },
  "& th": { color: "text.secondary", fontWeight: 600 },
  "& td:first-of-type, & th:first-of-type": { pl: { xs: 2, sm: 3 } },
  "& td:last-of-type, & th:last-of-type": { pr: { xs: 2, sm: 3 } },
  "& tbody tr:last-child td": { border: 0 },
  "& tbody tr:hover": { bgcolor: "action.hover" },
};

/** The same rows on small screens, where each one is a block. */
export const cardList = {
  listStyle: "none",
  m: 0,
  p: 0,
  "& > li": { px: 2, py: 1.75, borderTop: 1, borderColor: "divider" },
};
