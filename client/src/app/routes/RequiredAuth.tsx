import { Box, Skeleton } from "@mui/material";
import { useState, type ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../../features/account/accountApi";
import LoadError from "../shared/components/LoadError";

type Props = {
  adminOnly?: boolean;
};

export default function RequiredAuth({ adminOnly = false }: Props) {
  const { data: user, isLoading, error, refetch } = useUserInfoQuery();
  const location = useLocation();
  const [wasSignedIn, setWasSignedIn] = useState(false);

  if (user && !wasSignedIn) setWasSignedIn(true);

  // The admin pages bring their own frame, which isn't there yet
  const inFrame = (content: ReactNode) =>
    adminOnly ? <Box sx={{ p: "var(--gutter)" }}>{content}</Box> : content;

  if (isLoading)
    return inFrame(
      <Skeleton
        variant="rounded"
        height={320}
      />,
    );

  // Not knowing who is signed in isn't the same as being signed out
  const isUnknown = error && !("status" in error && error.status === 401);
  if (user === undefined && isUnknown)
    return inFrame(
      <LoadError
        message="We couldn't reach the shop"
        onRetry={refetch}
      />,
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

  if (adminOnly && !user.roles.includes("Admin"))
    return (
      <Navigate
        to="/"
        replace
      />
    );

  return <Outlet />;
}
