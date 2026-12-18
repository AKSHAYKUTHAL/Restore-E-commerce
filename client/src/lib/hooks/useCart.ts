import type { Item } from "../../app/models/cart";
import { getShortItems } from "../stock";
import {
  useClearCartMutation,
  useFetchCartQuery,
} from "../../features/cart/cartApi";

export const useCart = () => {
  const { data: cart, isLoading, isError, refetch } = useFetchCartQuery();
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
      // Whole numbers only, so rounding always matches the API to the cent
      const hundredths = Math.round(cart.coupon.percentOff * 100);
      discount = Math.round((subtotal * hundredths) / 10000);
    }
  }

  // Never discount more than the subtotal (same clamp as the API)
  discount = Math.min(discount, subtotal);

  const exceedsStock = getShortItems(cart?.items).length > 0;

  const total = subtotal - discount + deliveryFee;

  return {
    cart,
    isLoading,
    isError,
    refetch,
    subtotal,
    deliveryFee,
    discount,
    total,
    exceedsStock,
    clearCart,
  };
};
