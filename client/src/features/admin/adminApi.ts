import type { Dispatch } from "@reduxjs/toolkit";
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type { IProduct } from "../../app/models/product";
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
    // Nothing changed, and the form already shows the error
  }
};

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryWithErrorHandling,
  endpoints: (builder) => ({
    createProduct: builder.mutation<IProduct, FormData>({
      query: (data: FormData) => {
        return {
          url: "products",
          method: "POST",
          body: data,
        };
      },
      onQueryStarted: refreshShop,
    }),
    updateProduct: builder.mutation<
      { quantityInStock: number },
      { id: number; data: FormData }
    >({
      query: ({ id, data }) => {
        data.append("id", id.toString());
        return {
          url: "products",
          method: "PUT",
          body: data,
        };
      },
      onQueryStarted: refreshShop,
    }),
    deleteProduct: builder.mutation<void, number>({
      query: (id: number) => {
        return {
          url: `products/${id}`,
          method: "DELETE",
        };
      },
      onQueryStarted: refreshShop,
    }),
  }),
});

export const {
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} = adminApi;
