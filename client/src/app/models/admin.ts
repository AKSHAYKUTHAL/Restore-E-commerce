import type { IOrder } from "./order";
import type { Pagination } from "./pagination";
import type { IProduct } from "./product";

export type ProductStatus = "Live" | "Draft" | "Scheduled";

/** Without a start the sale is on already, and without an end it goes on. */
export type Sale = { price: number; start: string | null; end: string | null };

/** Here the price is the normal price, also during a sale. */
export interface IAdminProduct extends Omit<
  IProduct,
  "originalPrice" | "isNew" | "colours"
> {
  // Also before the sale starts, but not once it is over
  salePrice: number | null;
  saleStart: string | null;
  saleEnd: string | null;
  isOnSale: boolean;
  status: ProductStatus;
  // Only for scheduled products
  publishAt: string | null;
  costPrice: number | null;
  // Null means the usual level
  lowStockLevel: number | null;
  colour: string | null;
  // Products with the same one are one model in several colours
  colourGroup: string | null;
  isDeleted: boolean;
  // Customers who asked to hear when it is back in stock
  waitingForStock: number;
}

export type ProductView =
  "All" | "Sale" | "Draft" | "Low" | "Out" | "NoCost" | "Deleted";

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
  counts: {
    all: number;
    sale: number;
    draft: number;
    low: number;
    out: number;
    noCost: number;
    deleted: number;
  };
};

// Whatever is left out stays as it is
export type ProductChange = {
  // Without one, this is a new product
  id?: number;
  name?: string;
  description?: string;
  brand?: string;
  type?: string;
  price?: number;
  sale?: Sale;
  removeSale?: boolean;
  costPrice?: number;
  removeCostPrice?: boolean;
  quantityInStock?: number;
  // The stock that the new amount was based on
  loadedQuantity?: number;
  stockReason?: AdminStockReason;
  lowStockLevel?: number;
  removeLowStockLevel?: boolean;
  // Empty text removes these
  colour?: string;
  colourGroup?: string;
  // Links, with the main photo first
  photos?: string[];
  status?: ProductStatus;
  publishAt?: string;
  isDeleted?: boolean;
};

export type AdminStockReason =
  "Changed" | "Delivery" | "Damaged" | "Lost" | "Counted" | "Import";

export type StockChange = {
  id: number;
  date: string;
  change: number;
  stockAfter: number;
  reason:
    | AdminStockReason
    | "NewProduct"
    | "Order"
    | "OrderNotPaid"
    | "OrderRefunded"
    | "Returned";
  orderId: number | null;
  // Null when a customer or Stripe caused it
  changedBy: string | null;
};

export type StockHistory = { items: StockChange[]; pagination: Pagination };

export type ReorderProduct = {
  productId: number;
  name: string;
  pictureUrl: string;
  brand: string;
  type: string;
  quantityInStock: number;
  lowStockLevel: number;
  recentlySold: number;
  toOrder: number;
  costPrice: number | null;
};

// Days is the period that the sales and the suggestions are about
export type ReorderList = { days: number; products: ReorderProduct[] };

export type EmailSummary = {
  id: number;
  kind: string;
  to: string;
  // The order and the customer the email is about
  orderId: number | null;
  customer: string | null;
  subject: string;
  createdAt: string;
  sentAt: string | null;
  attempts: number;
  lastError: string | null;
};

// Whether an email service is set up, so emails are really sent
export type EmailList = {
  items: EmailSummary[];
  pagination: Pagination;
  canSend: boolean;
};

export type EmailGrouping = "Order" | "Customer" | "Kind" | "Day";

// Empty is every email
export type EmailState = "" | "Unsent" | "Retrying" | "Failed";

// Key opens the group: an order number ("none" for no order), an email address, a kind
// or a day (yyyy-MM-dd)
export type EmailGroup = {
  key: string;
  count: number;
  sent: number;
  failed: number;
  retrying: number;
  latestSubject: string;
  customer: string | null;
  latestAt: string;
};

export type EmailGroupList = {
  items: EmailGroup[];
  pagination: Pagination;
  canSend: boolean;
  // How the groups were made. Added by the client
  by?: EmailGrouping;
};

export type EmailGroupParams = {
  by: EmailGrouping;
  searchTerm: string;
  state: EmailState;
  pageNumber: number;
};

// Without a key, every email
export type EmailListParams = {
  by: EmailGrouping;
  key: string;
  pageNumber?: number;
};

export type AdminOrderParams = {
  searchTerm: string;
  status: string;
  problems: boolean;
  days: string;
  pageNumber: number;
  pageSize: number;
};

export type AdminOrders = {
  items: IOrder[];
  pagination: Pagination;
  counts: {
    all: number;
    toShip: number;
    shipped: number;
    delivered: number;
    problems: number;
  };
};

export type AdminOrder = {
  order: IOrder;
  paymentIntentId: string;
  // Only about refunded orders
  stockReturned: boolean;
  // Given back for returned items
  returnedAmount: number;
  // How many returns the customer asked for
  returns: number;
};

export type SalesSummary = {
  sales: number;
  // Null when nothing that was sold has a known cost
  profit: number | null;
  salesWithCost: number;
  orders: number;
  itemsSold: number;
  itemsWithoutCost: number;
  discounts: number;
  discountedOrders: number;
  refunds: number;
  refundedOrders: number;
};

export type SalesPoint = {
  date: string;
  // The last day it covers, which is the same day for daily points
  end: string;
  sales: number;
  profit: number;
  orders: number;
  items: number;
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

/** Both as 2026-12-20. */
export type Period = { from: string; to: string };

export type GroupSales = {
  name: string;
  sales: number;
  profit: number | null;
  quantity: number;
  itemsWithoutCost: number;
};

export type ProductSales = GroupSales & {
  productId: number;
  pictureUrl: string;
  brand: string;
  type: string;
};

export type StockForecast = {
  productId: number;
  name: string;
  pictureUrl: string;
  quantityInStock: number;
  recentlySold: number;
  daysLeft: number;
};

export type UnsoldProduct = {
  productId: number;
  name: string;
  pictureUrl: string;
  quantityInStock: number;
  // Null without a cost price
  tiedUp: number | null;
  // Null when it was never sold
  lastSold: string | null;
};

export type ProductAnalytics = {
  types: GroupSales[];
  brands: GroupSales[];
  products: ProductSales[];
  forecastDays: number;
  forecasts: StockForecast[];
  withoutForecast: number;
  unsold: UnsoldProduct[];
};

export type CustomerSummary = {
  newCustomers: number;
  returningCustomers: number;
  newSales: number;
  returningSales: number;
};

export type UnfinishedSummary = {
  orders: number;
  value: number;
  // Orders whose customer paid for another order later
  paidLater: number;
  allOrders: number;
};

export type TopCustomer = {
  email: string;
  name: string;
  orders: number;
  sales: number;
  lastOrder: string;
};

export type CustomerAnalytics = {
  current: CustomerSummary;
  previous: CustomerSummary;
  unfinished: UnfinishedSummary;
  previousUnfinished: UnfinishedSummary;
  topCustomers: TopCustomer[];
};

export type Attention = {
  outOfStock: number;
  lowStock: number;
  withoutCost: number;
  paymentMismatches: number;
  failedPayments: number;
  toShip: number;
};
