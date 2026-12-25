import type { Pagination } from "./pagination";

export type ReturnStatus = "Requested" | "Approved" | "Rejected" | "Refunded";

export type ReturnReason =
  | "DoesNotFit"
  | "Damaged"
  | "NotAsDescribed"
  | "WrongItem"
  | "ChangedMind"
  | "Other";

export const returnReasons: { value: ReturnReason; label: string }[] = [
  { value: "DoesNotFit", label: "It doesn't fit" },
  { value: "Damaged", label: "It arrived damaged" },
  { value: "NotAsDescribed", label: "It isn't as described" },
  { value: "WrongItem", label: "You sent the wrong item" },
  { value: "ChangedMind", label: "I changed my mind" },
  { value: "Other", label: "Another reason" },
];

export type ReturnItem = {
  orderItemId: number;
  productId: number;
  name: string;
  pictureUrl: string;
  price: number;
  quantity: number;
};

export type ReturnRequest = {
  id: number;
  orderId: number;
  createdAt: string;
  status: ReturnStatus;
  reason: ReturnReason;
  note: string | null;
  answer: string | null;
  decidedAt: string | null;
  // What was refunded, or for open returns what the refund will be
  refund: number;
  refundedAt: string | null;
  stockReturned: boolean;
  items: ReturnItem[];
};

export type OrderReturns = {
  returns: ReturnRequest[];
  // Null until the order has arrived
  returnUntil: string | null;
  canReturn: boolean;
  // How many of each order item can still be sent back, by its id
  returnable: Record<number, number>;
};

export type CreateReturn = {
  items: { orderItemId: number; quantity: number }[];
  reason: ReturnReason;
  note: string;
};

export type AdminReturn = {
  return: ReturnRequest;
  buyerEmail: string;
  customerName: string;
  orderTotal: number;
};

export type ReturnView = "" | "Requested" | "Approved" | "Done";

export type AdminReturnList = {
  items: AdminReturn[];
  pagination: Pagination;
  counts: { all: number; requested: number; approved: number; done: number };
};

export type AdminReturnParams = {
  searchTerm: string;
  view: ReturnView;
  pageNumber: number;
};
