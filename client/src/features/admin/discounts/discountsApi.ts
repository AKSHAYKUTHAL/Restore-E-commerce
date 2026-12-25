import type {
  CreateDiscount,
  DiscountCode,
} from "../../../app/models/discounts";
import { adminApi } from "../adminApi";

// Voucher codes, kept in Stripe
export const discountsApi = adminApi
  .enhanceEndpoints({ addTagTypes: ["Discounts"] })
  .injectEndpoints({
    endpoints: (builder) => ({
      fetchDiscounts: builder.query<DiscountCode[], void>({
        query: () => "admin/discounts",
        providesTags: ["Discounts"],
      }),
      createDiscount: builder.mutation<DiscountCode, CreateDiscount>({
        query: (body) => ({
          url: "admin/discounts",
          method: "POST",
          body,
        }),
        // The form shows what went wrong
        extraOptions: { hideErrorPopup: true },
        onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            // Shown straight away, without loading the list again
            dispatch(
              discountsApi.util.updateQueryData(
                "fetchDiscounts",
                undefined,
                (draft) => {
                  draft.unshift(data);
                },
              ),
            );
          } catch {
            // Shown in the form
          }
        },
      }),
      setDiscountActive: builder.mutation<
        void,
        { id: string; isActive: boolean }
      >({
        query: ({ id, isActive }) => ({
          url: `admin/discounts/${encodeURIComponent(id)}/active`,
          method: "PUT",
          body: { isActive },
        }),
        invalidatesTags: ["Discounts"],
      }),
    }),
  });

export const {
  useFetchDiscountsQuery,
  useCreateDiscountMutation,
  useSetDiscountActiveMutation,
} = discountsApi;
