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

const failedSave = "Something went wrong. Please try again";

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

    const responseData = result.error.data as ErrorResponse | null | undefined;
    const title =
      responseData && typeof responseData === "object" && "title" in responseData
        ? responseData.title
        : undefined;

    // Pages explain failed loading themselves, but a failed save must never go unnoticed
    const showFailedSave = (message: string) => {
      if (api.type === "mutation" && !extraOptions?.hideErrorPopup)
        toast.error(message);
    };

    switch (originalStatus) {
      case 400:
        if (typeof responseData === "string") {
          // Requests without extra options pass undefined here
          if (!extraOptions?.hideErrorPopup) toast.error(responseData);
        } else if (responseData && "errors" in responseData) {
          throw Object.values(responseData.errors).flat().join(", ");
        } else if (title) {
          toast.error(title);
        } else {
          showFailedSave(failedSave);
        }
        break;

      case 401:
        // Without a title the session ended, and the sign-in page says so
        if (title && !extraOptions?.hideErrorPopup) toast.error(title);
        break;

      case 403:
        if (typeof responseData === "object") toast.error("403 Forbidden");
        break;

      case 404:
        if (title) router.navigate("/not-found");
        else showFailedSave(failedSave);
        break;

      case 500:
        if (responseData && typeof responseData === "object")
          router.navigate("/server-error", { state: { error: responseData } });
        else showFailedSave(failedSave);
        break;

      // Such as no connection, or an answer that isn't from the API
      default:
        showFailedSave(failedSave);
        break;
    }
  }

  return result;
};
