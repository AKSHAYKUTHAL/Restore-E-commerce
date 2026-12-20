import { Box, Button, Grid2, Skeleton, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import LoadError from "../../app/shared/components/LoadError";
import OrderSummary from "../../app/shared/components/OrderSummary";
import FeaturedRail from "../home/FeaturedRail";
import { useFetchCartQuery } from "./cartApi";
import CartItem from "./CartItem";

export default function CartPage() {
  // Always reload, so the stock levels are current before checkout
  const { data, isLoading, isError, refetch } = useFetchCartQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading)
    return (
      <Skeleton
        variant="rounded"
        height={320}
      />
    );

  if (isError && !data)
    return (
      <LoadError
        message="Your cart didn't load"
        onRetry={refetch}
      />
    );

  if (!data || data.items.length === 0)
    return (
      <>
        <Typography
          variant="h2"
          component="h1"
        >
          Your cart is empty
        </Typography>
        <Button
          component={Link}
          to="/catalog"
          variant="contained"
          size="large"
          sx={{ mt: 4 }}
        >
          Shop the gear
        </Button>
        <Box sx={{ mt: { xs: 7, md: 10 } }}>
          <FeaturedRail />
        </Box>
      </>
    );

  return (
    <>
      <Typography
        variant="h2"
        component="h1"
        sx={{ mb: 3 }}
      >
        Your cart
      </Typography>
      <Grid2
        container
        spacing={{ xs: 4, md: 8 }}
      >
        <Grid2 size={{ xs: 12, md: 7 }}>
          {data.items.map((item) => (
            <CartItem
              item={item}
              key={item.productId}
            />
          ))}
        </Grid2>
        <Grid2 size={{ xs: 12, md: 5 }}>
          <OrderSummary />
        </Grid2>
      </Grid2>
    </>
  );
}
