export type ProductParams = {
  orderBy: string;
  searchTerm?: string;
  types: string[];
  brands: string[];
  onSale: boolean;
  // In cents, and without one there is no limit
  minPrice?: number;
  maxPrice?: number;
  // One product of each model instead of every colour
  onePerModel?: boolean;
  pageNumber: number;
  pageSize: number;
};
