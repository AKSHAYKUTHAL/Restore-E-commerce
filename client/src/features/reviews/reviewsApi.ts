import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type {
  AdminReviewList,
  AdminReviewParams,
  Review,
  ReviewInput,
  ReviewList,
  ReviewParams,
} from "../../app/models/review";
import { filterEmptyValues } from "../../lib/util";
import { catalogApi } from "../catalog/catalogApi";

// The stars on product cards and pages change with the reviews
const refreshProducts = async (
  _: unknown,
  {
    dispatch,
    queryFulfilled,
  }: {
    dispatch: (action: unknown) => unknown;
    queryFulfilled: Promise<unknown>;
  },
) => {
  try {
    await queryFulfilled;
    dispatch(catalogApi.util.invalidateTags(["Products"]));
  } catch {
    // The error is shown already
  }
};

export const reviewsApi = createApi({
  reducerPath: "reviewsApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["Reviews"],
  endpoints: (builder) => ({
    fetchReviews: builder.query<ReviewList, ReviewParams>({
      query: ({ productId, stars, ...params }) => ({
        url: `products/${productId}/reviews`,
        params: stars ? { ...params, stars } : params,
      }),
      providesTags: ["Reviews"],
    }),
    createReview: builder.mutation<
      Review,
      { productId: number; review: ReviewInput }
    >({
      query: ({ productId, review }) => ({
        url: `products/${productId}/reviews`,
        method: "POST",
        body: review,
      }),
      // The form shows what went wrong
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Reviews"],
      onQueryStarted: refreshProducts,
    }),
    updateReview: builder.mutation<
      Review,
      { productId: number; review: ReviewInput }
    >({
      query: ({ productId, review }) => ({
        url: `products/${productId}/reviews`,
        method: "PUT",
        body: review,
      }),
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["Reviews"],
      onQueryStarted: refreshProducts,
    }),
    deleteReview: builder.mutation<void, number>({
      query: (productId) => ({
        url: `products/${productId}/reviews`,
        method: "DELETE",
      }),
      invalidatesTags: ["Reviews"],
      onQueryStarted: refreshProducts,
    }),

    fetchAdminReviews: builder.query<AdminReviewList, AdminReviewParams>({
      query: (params) => ({
        url: "admin/reviews",
        params: { ...filterEmptyValues(params), pageSize: 20 },
      }),
      providesTags: ["Reviews"],
    }),
    setReviewHidden: builder.mutation<void, { id: number; isHidden: boolean }>({
      query: ({ id, isHidden }) => ({
        url: `admin/reviews/${id}/hidden`,
        method: "PUT",
        body: { isHidden },
      }),
      invalidatesTags: ["Reviews"],
      onQueryStarted: refreshProducts,
    }),
    replyToReview: builder.mutation<void, { id: number; reply: string }>({
      query: ({ id, reply }) => ({
        url: `admin/reviews/${id}/reply`,
        method: "PUT",
        body: { reply },
      }),
      invalidatesTags: ["Reviews"],
    }),
    deleteAdminReview: builder.mutation<void, number>({
      query: (id) => ({ url: `admin/reviews/${id}`, method: "DELETE" }),
      invalidatesTags: ["Reviews"],
      onQueryStarted: refreshProducts,
    }),
  }),
});

export const {
  useFetchReviewsQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
  useFetchAdminReviewsQuery,
  useSetReviewHiddenMutation,
  useReplyToReviewMutation,
  useDeleteAdminReviewMutation,
} = reviewsApi;
