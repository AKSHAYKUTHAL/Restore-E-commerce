import { catalogApi } from "./catalogApi";

type StockAlert = { isWaiting: boolean };

// "Email me when it's back", for sold-out products
export const stockAlertApi = catalogApi
  .enhanceEndpoints({ addTagTypes: ["StockAlert"] })
  .injectEndpoints({
    endpoints: (builder) => ({
      fetchStockAlert: builder.query<StockAlert, number>({
        query: (productId) => `products/${productId}/stock-alert`,
        providesTags: (_, __, productId) => [
          { type: "StockAlert", id: productId },
        ],
      }),
      setStockAlert: builder.mutation<
        StockAlert,
        { productId: number; isWaiting: boolean }
      >({
        query: ({ productId, isWaiting }) => ({
          url: `products/${productId}/stock-alert`,
          method: isWaiting ? "PUT" : "DELETE",
        }),
        onQueryStarted: async ({ productId }, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            dispatch(
              stockAlertApi.util.upsertQueryData(
                "fetchStockAlert",
                productId,
                data,
              ),
            );
          } catch {
            // Shown as a popup
          }
        },
      }),
    }),
  });

export const { useFetchStockAlertQuery, useSetStockAlertMutation } =
  stockAlertApi;
