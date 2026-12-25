import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type {
  AdminReturnList,
  AdminReturnParams,
  CreateReturn,
  OrderReturns,
  ReturnRequest,
} from "../../app/models/returns";
import { filterEmptyValues } from "../../lib/util";
import { adminApi } from "../admin/adminApi";
import { catalogApi } from "../catalog/catalogApi";

export const returnsApi = createApi({
  reducerPath: "returnsApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["Returns"],
  endpoints: (builder) => ({
    fetchOrderReturns: builder.query<OrderReturns, number>({
      query: (orderId) => `orders/${orderId}/returns`,
      providesTags: ["Returns"],
    }),
    createReturn: builder.mutation<
      ReturnRequest,
      { orderId: number; request: CreateReturn }
    >({
      query: ({ orderId, request }) => ({
        url: `orders/${orderId}/returns`,
        method: "POST",
        body: request,
      }),
      // The form shows what went wrong
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Returns"],
    }),
    cancelReturn: builder.mutation<void, { orderId: number; id: number }>({
      query: ({ orderId, id }) => ({
        url: `orders/${orderId}/returns/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Returns"],
    }),

    fetchAdminReturns: builder.query<AdminReturnList, AdminReturnParams>({
      query: (params) => ({
        url: "admin/returns",
        params: { ...filterEmptyValues(params), pageSize: 20 },
      }),
      providesTags: ["Returns"],
    }),
    approveReturn: builder.mutation<void, { id: number; answer: string }>({
      query: ({ id, answer }) => ({
        url: `admin/returns/${id}/approve`,
        method: "PUT",
        body: { answer },
      }),
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Returns"],
    }),
    rejectReturn: builder.mutation<void, { id: number; answer: string }>({
      query: ({ id, answer }) => ({
        url: `admin/returns/${id}/reject`,
        method: "PUT",
        body: { answer },
      }),
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Returns"],
    }),
    refundReturn: builder.mutation<void, { id: number; returnStock: boolean }>({
      query: ({ id, returnStock }) => ({
        url: `admin/returns/${id}/refund`,
        method: "POST",
        body: { returnStock },
      }),
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Returns"],
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
          // The stock, and what the order shows as given back, changed
          dispatch(adminApi.util.invalidateTags(["Products", "Orders"]));
          dispatch(catalogApi.util.invalidateTags(["Products"]));
        } catch {
          // The dialog shows what went wrong
        }
      },
    }),
  }),
});

export const {
  useFetchOrderReturnsQuery,
  useCreateReturnMutation,
  useCancelReturnMutation,
  useFetchAdminReturnsQuery,
  useApproveReturnMutation,
  useRejectReturnMutation,
  useRefundReturnMutation,
} = returnsApi;
