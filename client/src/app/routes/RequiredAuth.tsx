import { Skeleton } from "@mui/material";
import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../../features/account/accountApi";
import LoadError from "../shared/components/LoadError";

const adminRoutes = ["/inventory"];

export default function RequiredAuth() {
  const { data: user, isLoading, error, refetch } = useUserInfoQuery();
  const location = useLocation();
  const [wasSignedIn, setWasSignedIn] = useState(false);

  if (user && !wasSignedIn) setWasSignedIn(true);

  if (isLoading)
    return (
      <Skeleton
        variant="rounded"
        height={320}
      />
    );

  // Not knowing who is signed in isn't the same as being signed out
  const isUnknown = error && !("status" in error && error.status === 401);
  if (user === undefined && isUnknown)
    return (
      <LoadError
        message="We couldn't reach the shop"
        onRetry={refetch}
      />
    );

  if (!user)
    return (
      <Navigate
        to="/login"
        // Otherwise the Back button would return here and be sent away again
        replace
        state={{ from: location, signedOut: wasSignedIn }}
      />
    );

  if (
    adminRoutes.includes(location.pathname) &&
    !user.roles.includes("Admin")
  )
    return (
      <Navigate
        to="/"
        replace
      />
    );

  return <Outlet />;
}
