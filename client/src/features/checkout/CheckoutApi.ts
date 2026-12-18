import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type { ICart } from "../../app/models/cart";
import { cartApi } from "../cart/cartApi";

export const checkoutApi = createApi({
  reducerPath: "checkoutApi",
  baseQuery: baseQueryWithErrorHandling,
  endpoints: (builder) => ({
    createPaymentIntent: builder.mutation<ICart, void>({
      query: () => {
        return {
          url: "payments",
          method: "POST",
        };
      },
      extraOptions: { hideErrorPopup: true },
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            cartApi.util.updateQueryData("fetchCart", undefined, (draft) => {
              // Prices and stock too, which may have changed since the cart loaded
              Object.assign(draft, data);
            }),
          );
        } catch (error) {
          console.log("Payment intent creation falied : ", error);
        }
      },
    }),
  }),
});

export const { useCreatePaymentIntentMutation } = checkoutApi;
