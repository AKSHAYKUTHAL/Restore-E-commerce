import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import { Item, type ICart } from "../../app/models/cart";
import type { IProduct } from "../../app/models/product";
import Cookies from "js-cookie";

function isCartitem(product: IProduct | Item): product is Item {
  return (product as Item).quantity !== undefined;
}

export const cartApi = createApi({
  reducerPath: "cartApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["Cart"],
  endpoints: (builder) => ({
    fetchCart: builder.query<ICart, void>({
      query: () => "cart",
      providesTags: ["Cart"],
    }),
    addCartItem: builder.mutation<
      ICart,
      { product: IProduct | Item; quantity: number }
    >({
      query: ({ product, quantity }) => {
        const productId = isCartitem(product) ? product.productId : product.id;
        return {
          url: `cart?productId=${productId}&quantity=${quantity}`,
          method: "POST",
        };
      },
      onQueryStarted: async (
        { product, quantity },
        { dispatch, queryFulfilled },
      ) => {
        let isNewCart = false;
        const patchResult = dispatch(
          cartApi.util.updateQueryData("fetchCart", undefined, (draft) => {
            const productId = isCartitem(product)
              ? product.productId
              : product.id;

            if (!draft?.cartId) isNewCart = true;

            if (!isNewCart) {
              const existingItem = draft.items.find(
                (item) => item.productId === productId,
              );

              if (existingItem) existingItem.quantity += quantity;
              else
                draft.items.push(
                  isCartitem(product)
                    ? product
                    : { ...product, productId: product.id, quantity },
                );
            }
          }),
        );
        try {
          await queryFulfilled;
          if (isNewCart) dispatch(cartApi.util.invalidateTags(["Cart"]));
        } catch (error) {
          console.log(error);
          patchResult.undo();
          // dispatch(cartApi.util.invalidateTags(["Cart"]));
        }
      },
    }),
    removeCartItem: builder.mutation<
      void,
      { productId: number; quantity: number }
    >({
      query: ({ productId, quantity }) => ({
        url: `cart?productId=${productId}&quantity=${quantity}`,
        method: "DELETE",
      }),
      onQueryStarted: async (
        { productId, quantity },
        { dispatch, queryFulfilled },
      ) => {
        const patchResult = dispatch(
          cartApi.util.updateQueryData("fetchCart", undefined, (draft) => {
            const itemIndex = draft.items.findIndex(
              (item) => item.productId === productId,
            );
            if (itemIndex >= 0) {
              draft.items[itemIndex].quantity -= quantity;
              if (draft.items[itemIndex].quantity <= 0) {
                draft.items.splice(itemIndex, 1);
              }
            }
          }),
        );

        try {
          await queryFulfilled;
        } catch (error) {
          console.log(error);
          patchResult.undo();
          // dispatch(cartApi.util.invalidateTags(["Cart"]));
        }
      },
    }),
    clearCart: builder.mutation<void, void>({
      queryFn: () => ({ data: undefined }),
      onQueryStarted: async (_, { dispatch }) => {
        dispatch(
          cartApi.util.updateQueryData("fetchCart", undefined, (draft) => {
            draft.items = [];
            draft.cartId = "";
          }),
        );
        Cookies.remove("cartId");
      },
    }),
    addCoupon: builder.mutation<ICart, string>({
      query: (promoCode) => ({
        url: `cart/${promoCode}`,
        method: "POST",
      }),
      extraOptions: { hideErrorPopup: true },
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        try {
          const { data: updateCart } = await queryFulfilled;
          dispatch(
            cartApi.util.updateQueryData("fetchCart", undefined, (draft) => {
              Object.assign(draft, updateCart);
            }),
          );
        } catch (error) {
          console.log(error);
        }
      },
    }),
    removeCoupon: builder.mutation<ICart, void>({
      query: () => ({
        url: `cart/remove-coupon`,
        method: "DELETE",
      }),
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
          dispatch(
            cartApi.util.updateQueryData("fetchCart", undefined, (draft) => {
              draft.coupon = null;
            }),
          );
        } catch (error) {
          console.log(error);
        }
      },
    }),
  }),
});

export const {
  useFetchCartQuery,
  useAddCartItemMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
  useAddCouponMutation,
  useRemoveCouponMutation,
} = cartApi;
