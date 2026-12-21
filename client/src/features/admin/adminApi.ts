import type { Dispatch } from "@reduxjs/toolkit";
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type {
  AdminOrder,
  AdminOrderParams,
  AdminOrders,
  AdminProductParams,
  AdminProducts,
  AdminStockReason,
  Analytics,
  Attention,
  CustomerAnalytics,
  EmailGroupList,
  EmailGroupParams,
  EmailList,
  EmailListParams,
  IAdminProduct,
  Period,
  ProductAnalytics,
  ProductChange,
  ReorderList,
  StockHistory,
} from "../../app/models/admin";
import type { IProduct, ProductFilters } from "../../app/models/product";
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

// Minutes to add to UTC for the time here, so emails are grouped by the days of the admin
const offset = () => -new Date().getTimezoneOffset();

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryWithErrorHandling,
  // A refused change means the list was out of date, so mutations always reload it
  tagTypes: ["Products", "Orders", "Emails"],
  endpoints: (builder) => ({
    fetchAnalytics: builder.query<Analytics, Period>({
      query: (period) => ({
        url: "admin/analytics",
        params: { ...period, timeZone },
      }),
      // Profit of older orders uses the current cost prices
      providesTags: ["Products", "Orders"],
    }),
    fetchProductAnalytics: builder.query<ProductAnalytics, Period>({
      query: (period) => ({
        url: "admin/analytics/products",
        params: { ...period, timeZone },
      }),
      providesTags: ["Products", "Orders"],
    }),
    fetchCustomerAnalytics: builder.query<CustomerAnalytics, Period>({
      query: (period) => ({
        url: "admin/analytics/customers",
        params: { ...period, timeZone },
      }),
      providesTags: ["Orders"],
    }),
    fetchAttention: builder.query<Attention, void>({
      query: () => "admin/attention",
      providesTags: ["Products", "Orders"],
    }),
    fetchAdminProducts: builder.query<AdminProducts, AdminProductParams>({
      query: (params) => ({
        url: "admin/products",
        params: filterEmptyValues(params),
      }),
      providesTags: ["Products"],
    }),
    // Every page at once
    fetchAllProducts: builder.query<
      IAdminProduct[],
      Omit<AdminProductParams, "pageNumber" | "pageSize">
    >({
      query: (params) => ({
        url: "admin/products/all",
        params: filterEmptyValues(params),
      }),
      providesTags: ["Products"],
    }),
    // Also the brands and types that only drafts have
    fetchProductFilters: builder.query<ProductFilters, void>({
      query: () => "admin/products/filters",
      providesTags: ["Products"],
    }),
    fetchPreview: builder.query<IProduct, number>({
      query: (id) => `admin/products/${id}/preview`,
      providesTags: ["Products"],
    }),
    fetchHomeProducts: builder.query<IAdminProduct[], void>({
      query: () => "admin/home-products",
      providesTags: ["Products"],
    }),
    saveHomeProducts: builder.mutation<void, number[]>({
      query: (body) => ({ url: "admin/home-products", method: "PUT", body }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    fetchStockHistory: builder.query<
      StockHistory,
      { id: number; pageNumber: number; pageSize: number }
    >({
      query: ({ id, ...params }) => ({
        url: `admin/products/${id}/stock-history`,
        params,
      }),
      providesTags: ["Products", "Orders"],
    }),
    fetchReorderList: builder.query<ReorderList, void>({
      query: () => "admin/reorder",
      providesTags: ["Products", "Orders"],
    }),
    fetchEmailGroups: builder.query<EmailGroupList, EmailGroupParams>({
      query: (params) => ({
        url: "admin/emails/groups",
        params: {
          ...filterEmptyValues(params),
          pageSize: 20,
          offset: offset(),
        },
      }),
      // So a list that is still shown while the next one loads keeps its own titles
      transformResponse: (list: EmailGroupList, _, { by }) => ({ ...list, by }),
      providesTags: ["Emails"],
    }),
    // The newest 50 of a group, which is more than a group usually has
    fetchEmails: builder.query<EmailList, EmailListParams>({
      query: ({ by, key, pageNumber = 1 }) => ({
        url: "admin/emails",
        params: { by, key, pageNumber, pageSize: 50, offset: offset() },
      }),
      providesTags: ["Emails"],
    }),
    sendEmailAgain: builder.mutation<void, number>({
      query: (id) => ({ url: `admin/emails/${id}/send-again`, method: "POST" }),
      invalidatesTags: ["Emails"],
    }),
    fetchEmail: builder.query<string, number>({
      query: (id) => ({
        url: `admin/emails/${id}`,
        responseHandler: "text",
      }),
    }),
    fetchAdminOrders: builder.query<AdminOrders, AdminOrderParams>({
      query: (params) => ({
        url: "admin/orders",
        params: filterEmptyValues(params),
      }),
      providesTags: ["Orders"],
    }),
    fetchAdminOrder: builder.query<AdminOrder, number>({
      query: (id) => `admin/orders/${id}`,
      providesTags: ["Orders"],
    }),
    shipOrder: builder.mutation<
      void,
      { id: number; carrier: string; trackingNumber: string }
    >({
      query: ({ id, ...body }) => ({
        url: `admin/orders/${id}/shipping`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Orders"],
    }),
    deliverOrder: builder.mutation<void, number>({
      query: (id) => ({ url: `admin/orders/${id}/delivered`, method: "PUT" }),
      invalidatesTags: ["Orders"],
    }),
    undoOrderStatus: builder.mutation<void, { id: number; status: string }>({
      query: ({ id, status }) => ({
        url: `admin/orders/${id}/status/${status}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Orders"],
    }),
    refundOrder: builder.mutation<void, { id: number; returnStock: boolean }>({
      query: ({ id, ...body }) => ({
        url: `admin/orders/${id}/refund`,
        method: "POST",
        body,
      }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Orders", "Products"],
    }),
    returnStock: builder.mutation<void, number>({
      query: (id) => ({
        url: `admin/orders/${id}/return-stock`,
        method: "POST",
      }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Orders", "Products"],
    }),
    createProduct: builder.mutation<{ id: number }, FormData>({
      query: (data) => ({ url: "products", method: "POST", body: data }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    updateProduct: builder.mutation<{ quantityInStock: number }, FormData>({
      query: (data) => ({ url: "products", method: "PUT", body: data }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    // Saves all of them, or none
    changeProducts: builder.mutation<void, ProductChange[]>({
      query: (body) => ({ url: "products/bulk", method: "PUT", body }),
      onQueryStarted: refreshShop,
      invalidatesTags: ["Products"],
    }),
    updateStock: builder.mutation<
      { quantityInStock: number },
      {
        id: number;
        quantityInStock: number;
        loadedQuantity: number;
        stockReason: AdminStockReason;
      }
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
  useFetchProductAnalyticsQuery,
  useFetchCustomerAnalyticsQuery,
  useFetchAttentionQuery,
  useFetchAdminProductsQuery,
  useFetchAllProductsQuery,
  useLazyFetchAllProductsQuery,
  useFetchProductFiltersQuery,
  useFetchPreviewQuery,
  useFetchHomeProductsQuery,
  useSaveHomeProductsMutation,
  useFetchStockHistoryQuery,
  useFetchReorderListQuery,
  useFetchEmailGroupsQuery,
  useFetchEmailsQuery,
  useSendEmailAgainMutation,
  useFetchEmailQuery,
  useFetchAdminOrdersQuery,
  useFetchAdminOrderQuery,
  useShipOrderMutation,
  useDeliverOrderMutation,
  useUndoOrderStatusMutation,
  useRefundOrderMutation,
  useReturnStockMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
  useChangeProductsMutation,
  useUpdateStockMutation,
  useUpdatePriceMutation,
  useUpdateCostPriceMutation,
  useDeleteProductMutation,
  useRestoreProductMutation,
} = adminApi;
