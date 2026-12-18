import { Skeleton } from "@mui/material";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../../features/account/accountApi";

/**
 * Sign-in and register make no sense once signed in. This also takes people onwards
 * right after they sign in.
 */
export default function GuestOnly() {
  const { data: user, isLoading } = useUserInfoQuery();
  const { state } = useLocation();

  if (isLoading)
    return (
      <Skeleton
        variant="rounded"
        height={320}
      />
    );

  if (user)
    return (
      <Navigate
        to={state?.from ?? "/catalog"}
        replace
      />
    );

  return <Outlet />;
}
