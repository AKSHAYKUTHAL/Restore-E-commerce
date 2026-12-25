import type { IProduct } from "./product";

export interface ICart {
  cartId: string;
  items: Item[];
  clientSecret?: string;
  paymentId?: string;
  coupon?: ICoupon | null;
  // Only in the answer when checkout starts or refreshes
  removedVoucher?: string | null;
  paidOrderId?: number | null;
}

export class Item {
  constructor(product: IProduct, quantity: number) {
    this.productId = product.id;
    this.name = product.name;
    this.price = product.price;
    this.originalPrice = product.originalPrice;
    this.pictureUrl = product.pictureUrl;
    this.brand = product.brand;
    this.type = product.type;
    this.quantity = quantity;
    this.quantityInStock = product.quantityInStock;
  }

  productId: number;
  name: string;
  price: number;
  // Only during a sale
  originalPrice?: number | null;
  pictureUrl: string;
  brand: string;
  type: string;
  quantity: number;
  quantityInStock: number;
  // Deleted, or taken out of the shop
  isUnavailable?: boolean;
}

export interface ICoupon {
  name: string;
  amountOff?: number | null;
  percentOff?: number | null;
  promotionCode: string;
  couponId: string;
  promotionCodeId?: string | null;
  // The subtotal needed: below it the voucher stays, without a discount
  minimumAmount?: number | null;
  maxRedemptions?: number | null;
}
