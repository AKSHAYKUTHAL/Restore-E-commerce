import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import { catalogApi } from "../catalog/catalogApi";
import type { IOrder, ICreateOrder } from "../../app/models/order";

export const orderApi = createApi({
  reducerPath: "orderApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["Orders"],
  endpoints: (builder) => ({
    fetchOrders: builder.query<IOrder[], void>({
      query: () => "orders",
      providesTags: ["Orders"],
    }),
    fetchOrderDetailed: builder.query<IOrder, number>({
      query: (id) => ({
        url: `orders/${id}`,
      }),
    }),
    createOrder: builder.mutation<IOrder, ICreateOrder>({
      query: (order) => ({
        url: "orders",
        method: "POST",
        body: order,
      }),
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Orders"],
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        // An order takes stock, and a refusal means the stock shown was out of date
        await queryFulfilled.catch(() => {});
        dispatch(catalogApi.util.invalidateTags(["Products"]));
      },
    }),
  }),
});

export const {
  useFetchOrdersQuery,
  useFetchOrderDetailedQuery,
  useCreateOrderMutation,
} = orderApi;
