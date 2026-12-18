import {
  fetchBaseQuery,
  type BaseQueryApi,
  type FetchArgs,
} from "@reduxjs/toolkit/query";
import { startLoading, stopLoading } from "../layout/uiSlice";
import { toast } from "react-toastify";
import { router } from "../routes/Routes";

// For requests whose errors are already explained on the page
type ExtraOptions = { hideErrorPopup?: boolean };

type ErrorResponse = string | { title: string } | { errors: string[] };

const customBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL,
  credentials: "include",
});

const sleep = () => new Promise((resolve) => setTimeout(resolve, 500));

export const baseQueryWithErrorHandling = async (
  args: string | FetchArgs,
  api: BaseQueryApi,
  extraOptions: ExtraOptions,
) => {
  api.dispatch(startLoading());

  if (import.meta.env.DEV) await sleep();

  const result = await customBaseQuery(args, api, extraOptions);
  api.dispatch(stopLoading());

  if (result.error) {
    const originalStatus =
      result.error.status === "PARSING_ERROR" && result.error.originalStatus
        ? result.error.originalStatus
        : result.error.status;

    const responseData = result.error.data as ErrorResponse;

    switch (originalStatus) {
      case 400:
        if (typeof responseData === "string") {
          // Requests without extra options pass undefined here
          if (!extraOptions?.hideErrorPopup) toast.error(responseData);
        } else if ("errors" in responseData) {
          throw Object.values(responseData.errors).flat().join(", ");
        } else {
          toast.error(responseData.title);
        }
        break;

      case 401:
        if (
          !extraOptions?.hideErrorPopup &&
          typeof responseData === "object" &&
          "title" in responseData
        )
          toast.error(responseData.title);
        break;

      case 403:
        if (typeof responseData === "object") toast.error("403 Forbidden");
        break;

      case 404:
        if (typeof responseData === "object" && "title" in responseData)
          router.navigate("/not-found");
        break;

      case 500:
        if (typeof responseData === "object")
          router.navigate("/server-error", { state: { error: responseData } });
        break;

      default:
        break;
    }
  }

  return result;
};
