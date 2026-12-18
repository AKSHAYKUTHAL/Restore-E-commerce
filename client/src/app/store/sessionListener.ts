import {
  createListenerMiddleware,
  isRejectedWithValue,
} from "@reduxjs/toolkit";
import { accountApi } from "../../features/account/accountApi";

const sessionListener = createListenerMiddleware<{
  accountApi: ReturnType<typeof accountApi.reducer>;
}>();
export const sessionMiddleware = sessionListener.middleware;

// The API no longer recognises this user, for example because the session expired or
// they signed out in another tab. Protected pages then ask them to sign in again.
sessionListener.startListening({
  predicate: (action) => {
    if (!isRejectedWithValue(action)) return false;

    const { status } = action.payload as { status?: unknown };
    const { endpointName } = action.meta.arg as { endpointName?: string };
    // A failed sign-in is just a wrong password
    return status === 401 && endpointName !== "login";
  },
  effect: (_, { dispatch }) => {
    dispatch(
      accountApi.util.updateQueryData("userInfo", undefined, () => null),
    );
  },
});
