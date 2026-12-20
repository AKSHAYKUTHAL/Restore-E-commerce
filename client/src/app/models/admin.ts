import type { IOrder } from "./order";
import type { Pagination } from "./pagination";
import type { IProduct } from "./product";

export interface IAdminProduct extends IProduct {
  costPrice: number | null;
  isDeleted: boolean;
}

export type ProductView = "All" | "Low" | "Out" | "NoCost" | "Deleted";

export type AdminProductParams = {
  view: ProductView;
  searchTerm: string;
  brands: string;
  types: string;
  orderBy: string;
  pageNumber: number;
  pageSize: number;
};

export type AdminProducts = {
  items: IAdminProduct[];
  pagination: Pagination;
  counts: { all: number; low: number; out: number; noCost: number; deleted: number };
};

// Whatever is left out stays as it is
export type ProductChange = {
  id: number;
  name?: string;
  description?: string;
  brand?: string;
  type?: string;
  price?: number;
  costPrice?: number;
  removeCostPrice?: boolean;
  quantityInStock?: number;
  // The stock that the new amount was based on
  loadedQuantity?: number;
  isDeleted?: boolean;
};

export type AdminOrderParams = {
  searchTerm: string;
  status: string;
  days: string;
  pageNumber: number;
  pageSize: number;
};

export type AdminOrders = { items: IOrder[]; pagination: Pagination };

export type AdminOrder = {
  order: IOrder;
  paymentIntentId: string;
  // Only about refunded orders
  stockReturned: boolean;
};

export type SalesSummary = {
  sales: number;
  // Null when nothing that was sold has a known cost
  profit: number | null;
  salesWithCost: number;
  orders: number;
  itemsSold: number;
  itemsWithoutCost: number;
};

export type SalesPoint = {
  date: string;
  sales: number;
  profit: number;
  orders: number;
};

export type BestSeller = {
  productId: number;
  name: string;
  pictureUrl: string;
  sales: number;
  quantity: number;
};

export type Analytics = {
  current: SalesSummary;
  previous: SalesSummary;
  daysPerPoint: number;
  points: SalesPoint[];
  bestByMoney: BestSeller[];
  bestByQuantity: BestSeller[];
};

export type Attention = {
  outOfStock: number;
  lowStock: number;
  withoutCost: number;
  paymentMismatches: number;
  failedPayments: number;
  toShip: number;
};
