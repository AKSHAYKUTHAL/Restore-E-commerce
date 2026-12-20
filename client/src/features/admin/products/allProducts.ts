/** No filters: every product that isn't deleted. */
export const allProducts = {
  view: "All",
  searchTerm: "",
  brands: "",
  types: "",
  orderBy: "name",
} as const;

export const deletedProducts = { ...allProducts, view: "Deleted" } as const;
