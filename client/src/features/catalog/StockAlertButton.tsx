import {
  CheckCircleOutline,
  NotificationsActiveOutlined,
} from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import { Box, Button, Typography } from "@mui/material";
import { Link, useLocation } from "react-router-dom";
import { useUserInfoQuery } from "../account/accountApi";
import {
  useFetchStockAlertQuery,
  useSetStockAlertMutation,
} from "./stockAlertApi";

type Props = { productId: number };

/** For sold-out products: one email, and a notification, when it's back. */
export default function StockAlertButton({ productId }: Props) {
  const location = useLocation();
  const { data: user, isLoading: isUserLoading } = useUserInfoQuery();
  const { data: alert, isLoading } = useFetchStockAlertQuery(productId, {
    skip: !user,
  });
  const [setAlert, { isLoading: isSaving }] = useSetStockAlertMutation();

  if (isUserLoading || (user && isLoading)) return null;

  if (!user)
    return (
      <Box>
        <Button
          component={Link}
          to="/login"
          state={{ from: location }}
          variant="outlined"
          size="large"
          startIcon={<NotificationsActiveOutlined />}
        >
          Sign in to hear when it's back
        </Button>
      </Box>
    );

  if (alert?.isWaiting)
    return (
      <Box
        role="status"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 2,
          rowGap: 0.5,
        }}
      >
        <Typography
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            fontWeight: 600,
          }}
        >
          <CheckCircleOutline color="success" />
          We'll email you when it's back
        </Typography>
        <LoadingButton
          color="inherit"
          size="small"
          loading={isSaving}
          onClick={() => setAlert({ productId, isWaiting: false })}
        >
          Don't email me
        </LoadingButton>
      </Box>
    );

  return (
    <Box>
      <LoadingButton
        variant="contained"
        size="large"
        loading={isSaving}
        startIcon={<NotificationsActiveOutlined />}
        onClick={() => setAlert({ productId, isWaiting: true })}
      >
        Email me when it's back
      </LoadingButton>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mt: 0.75 }}
      >
        Just once, to {user.email}.
      </Typography>
    </Box>
  );
}
