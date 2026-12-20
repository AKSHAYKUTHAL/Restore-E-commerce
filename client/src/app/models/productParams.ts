export type ProductParams = {
  orderBy: string;
  searchTerm?: string;
  types: string[];
  brands: string[];
  onSale: boolean;
  pageNumber: number;
  pageSize: number;
};
