import type { Item } from "../../app/models/cart";
import {
  useClearCartMutation,
  useFetchCartQuery,
} from "../../features/cart/cartApi";

export const useCart = () => {
  const { data: cart } = useFetchCartQuery();
  const [clearCart] = useClearCartMutation();

  const subtotal =
    cart?.items.reduce(
      (sum: number, item: Item) => sum + item.price * item.quantity,
      0,
    ) ?? 0;

  const deliveryFee = subtotal > 10000 ? 0 : 500;

  let discount = 0;

  if (cart?.coupon) {
    if (cart.coupon.amountOff) {
      discount = cart.coupon.amountOff;
    } else if (cart.coupon.percentOff) {
      discount = Math.round(subtotal * (cart.coupon.percentOff / 100));
    }
  }

  // Never discount more than the subtotal (same clamp as the API)
  discount = Math.min(discount, subtotal);

  // Stock can drop after an item was added, for example when someone else buys it
  const exceedsStock =
    cart?.items.some((item) => item.quantity > item.quantityInStock) ?? false;

  const total = subtotal - discount + deliveryFee;

  return {
    cart,
    subtotal,
    deliveryFee,
    discount,
    total,
    exceedsStock,
    clearCart,
  };
};
