import { createApi } from "@reduxjs/toolkit/query/react";
import type { Category, IProduct } from "../../app/models/product";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type { ProductParams } from "../../app/models/productParams";
import { filterEmptyValues } from "../../lib/util";
import type { Pagination } from "../../app/models/pagination";

export const catalogApi = createApi({
  reducerPath: "catalogApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["Products"],
  endpoints: (builder) => ({
    fetchProducts: builder.query<
      { items: IProduct[]; pagination: Pagination },
      ProductParams
    >({
      query: (productParams) => {
        return {
          url: "products",
          params: filterEmptyValues(productParams),
        };
      },
      transformResponse: (items: IProduct[], meta) => {
        const paginationHeader = meta?.response?.headers.get("Pagination");
        const pagination = paginationHeader
          ? JSON.parse(paginationHeader)
          : null;
        return { items, pagination };
      },
      providesTags: ["Products"],
    }),
    fetchProductDetails: builder.query<IProduct, number>({
      query: (productId) => `products/${productId}`,
      providesTags: ["Products"],
    }),
    fetchFilters: builder.query<{ brands: string[]; types: string[] }, void>({
      query: () => "products/filters",
      providesTags: ["Products"],
    }),
    fetchCategories: builder.query<Category[], void>({
      query: () => "products/categories",
      providesTags: ["Products"],
    }),
  }),
});

export const {
  useFetchProductDetailsQuery,
  useFetchProductsQuery,
  useFetchFiltersQuery,
  useFetchCategoriesQuery,
} = catalogApi;
