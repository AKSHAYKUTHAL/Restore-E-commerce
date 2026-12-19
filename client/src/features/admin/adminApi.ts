import type { Dispatch } from "@reduxjs/toolkit";
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type {
  AdminOrder,
  AdminOrderParams,
  AdminOrders,
  AdminProductParams,
  AdminProducts,
  Analytics,
  Attention,
} from "../../app/models/admin";
import type { IProduct } from "../../app/models/product";
import { filterEmptyValues } from "../../lib/util";
import { catalogApi } from "../catalog/catalogApi";

// The shop caches products, so it has to reload them after an admin changes one
const refreshShop = async (
  _: unknown,
  api: { dispatch: Dispatch; queryFulfilled: Promise<unknown> },
) => {
  try {
    await api.queryFulfilled;
    api.dispatch(catalogApi.util.invalidateTags(["Products"]));
  } catch {
    // Nothing changed, and the page already shows the error
  }
};

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryWithErrorHandling,
  // A refused change means the list was out of date, so mutations always reload it
  tagTypes: ["Products"],
  endpoints: (builder) => ({
    fetchAnalytics: builder.query<Analytics, number>({
      query: (days) => ({ url: "admin/analytics", params: { days, timeZone } }),
      // Profit of older orders uses the current cost prices
      providesTags: ["Products"],
    }),
    fetchAttention: builder.query<Attention, void>({
      query: () => "admin/attention",
      providesTags: ["Products"],
    }),
    fetchAdminProducts: builder.query<AdminProducts, AdminProductParams>({
      query: (params) => ({
        url: "admin/products",
        params: filterEmptyValues(params),
      }),
      providesTags: ["Products"],
    }),
    fetchAdminOrders: builder.query<AdminOrders, AdminOrderParams>({
      query: (params) => ({
        url: "admin/orders",
        params: filterEmptyValues(params),
      }),
    }),
    fetchAdminOrder: builder.query<AdminOrder, number>({
      query: (id) => `admin/orders/${id}`,
    }),
    createProduct: builder.mutation<IProduct, FormData>({
      query: (data) => ({ url: "products", method: "POST", body: data }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    updateProduct: builder.mutation<{ quantityInStock: number }, FormData>({
      query: (data) => ({ url: "products", method: "PUT", body: data }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    updateStock: builder.mutation<
      { quantityInStock: number },
      { id: number; quantityInStock: number; loadedQuantity: number }
    >({
      query: ({ id, ...body }) => ({
        url: `products/${id}/stock`,
        method: "PUT",
        body,
      }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    updatePrice: builder.mutation<void, { id: number; price: number }>({
      query: ({ id, ...body }) => ({
        url: `products/${id}/price`,
        method: "PUT",
        body,
      }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    updateCostPrice: builder.mutation<
      void,
      { id: number; costPrice: number | null }
    >({
      query: ({ id, ...body }) => ({
        url: `products/${id}/cost-price`,
        method: "PUT",
        body,
      }),
      // Shoppers never see the cost, so the shop has nothing to reload
      invalidatesTags: ["Products"],
    }),
    deleteProduct: builder.mutation<void, number>({
      query: (id) => ({ url: `products/${id}`, method: "DELETE" }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    restoreProduct: builder.mutation<void, number>({
      query: (id) => ({ url: `products/${id}/restore`, method: "POST" }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
  }),
});

export const {
  useFetchAnalyticsQuery,
  useFetchAttentionQuery,
  useFetchAdminProductsQuery,
  useFetchAdminOrdersQuery,
  useFetchAdminOrderQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useUpdateStockMutation,
  useUpdatePriceMutation,
  useUpdateCostPriceMutation,
  useDeleteProductMutation,
  useRestoreProductMutation,
} = adminApi;
