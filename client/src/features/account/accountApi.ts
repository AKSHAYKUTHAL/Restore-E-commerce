import type { Dispatch } from "@reduxjs/toolkit";
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type { Address, User } from "../../app/models/user";
import type {
  ForgotSchema,
  LoginSchema,
  NameSchema,
  PasswordSchema,
  RegisterSchema,
  ResetSchema,
} from "../../lib/schemas/accountSchemas";
import { stockAlertApi } from "../catalog/stockAlertApi";
import { orderApi } from "../orders/orderApi";
import { returnsApi } from "../returns/returnsApi";

// Someone else may have been signed in before
const startSession = async (
  _: unknown,
  api: { dispatch: Dispatch; queryFulfilled: Promise<unknown> },
) => {
  try {
    await api.queryFulfilled;
    api.dispatch(accountApi.util.invalidateTags(["UserInfo"]));
    api.dispatch(orderApi.util.resetApiState());
    api.dispatch(returnsApi.util.resetApiState());
    api.dispatch(stockAlertApi.util.invalidateTags(["StockAlert"]));
  } catch {
    // The form shows the error
  }
};

export const accountApi = createApi({
  reducerPath: "accountApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["UserInfo"],
  endpoints: (builder) => ({
    login: builder.mutation<void, LoginSchema>({
      query: (body) => ({ url: "account/login", method: "POST", body }),
      // The form shows what went wrong
      extraOptions: { hideErrorPopup: true },
      onQueryStarted: startSession,
    }),
    register: builder.mutation<void, RegisterSchema>({
      query: (body) => ({ url: "account/register", method: "POST", body }),
      extraOptions: { hideErrorPopup: true },
      onQueryStarted: startSession,
    }),
    forgotPassword: builder.mutation<void, ForgotSchema>({
      query: (body) => ({
        url: "account/forgot-password",
        method: "POST",
        body,
      }),
      extraOptions: { hideErrorPopup: true },
    }),
    resetPassword: builder.mutation<
      void,
      ResetSchema & { email: string; token: string }
    >({
      query: (body) => ({
        url: "account/reset-password",
        method: "POST",
        body,
      }),
      extraOptions: { hideErrorPopup: true },
    }),
    updateProfile: builder.mutation<void, NameSchema>({
      query: (body) => ({ url: "account/profile", method: "PUT", body }),
      extraOptions: { hideErrorPopup: true },
      invalidatesTags: ["UserInfo"],
    }),
    changePassword: builder.mutation<void, PasswordSchema>({
      query: (body) => ({ url: "account/password", method: "PUT", body }),
      extraOptions: { hideErrorPopup: true },
      // A first password changes what the page shows
      invalidatesTags: ["UserInfo"],
    }),
    // Whether the shop has the keys for "Continue with Google"
    googleAvailable: builder.query<boolean, void>({
      query: () => "account/google/available",
    }),
    userInfo: builder.query<User | null, void>({
      query: () => "account/user-info",
      providesTags: ["UserInfo"],
    }),
    logout: builder.mutation({
      query: () => ({
        url: "account/logout",
        method: "POST",
      }),
      async onQueryStarted(_, { queryFulfilled }) {
        await queryFulfilled;
        // A full page load, so nothing personal stays in memory for the next person
        window.location.assign("/");
      },
    }),
    fetchAddress: builder.query<Address, void>({
      query: () => ({
        url: "account/address",
      }),
      // Belongs to the signed-in user, so it is dropped when that changes
      providesTags: ["UserInfo"],
    }),
    updateUserAddress: builder.mutation<Address, Address>({
      query: (address) => ({
        url: "account/address",
        method: "POST",
        body: address,
      }),
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        try {
          const { data } = await queryFulfilled;
          // Also works for a first address, when there is nothing cached to change
          dispatch(
            accountApi.util.upsertQueryData("fetchAddress", undefined, data),
          );
        } catch (error) {
          console.log(error);
        }
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useUserInfoQuery,
  useGoogleAvailableQuery,
  useFetchAddressQuery,
  useUpdateUserAddressMutation,
} = accountApi;
