export interface IOrder {
  id: number;
  buyerEmail: string;
  shippingAddress: IShippingAddress;
  orderDate: string;
  orderItems: IOrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  // The voucher used. Older orders don't have it
  promotionCode?: string | null;
  total: number;
  orderStatus: string;
  paymentSummary: IPaymentSummary;
  carrier: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  refundedAt: string | null;
}

export interface IShippingAddress {
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface IOrderItem {
  id: number;
  productId: number;
  name: string;
  pictureUrl: string;
  price: number;
  quantity: number;
}

export interface IPaymentSummary {
  last4: number | string;
  brand: string;
  exp_month: number;
  exp_year: number;
}

export interface ICreateOrder {
  shippingAddress: IShippingAddress;
  paymentSummary: IPaymentSummary;
  expectedTotal: number;
  expectedItems: { productId: number; quantity: number; price: number }[];
}
