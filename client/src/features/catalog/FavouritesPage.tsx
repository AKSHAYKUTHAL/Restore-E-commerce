import { Button, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import LoadError from "../../app/shared/components/LoadError";
import { useAppSelector } from "../../app/store/store";
import { useFetchProductListQuery } from "./catalogApi";
import ProductList from "./ProductList";

export default function FavouritesPage() {
  const ids = useAppSelector((state) => state.ui.favourites);
  const { data, isError, isFetching, refetch } = useFetchProductListQuery(ids, {
    skip: ids.length === 0,
  });
  // Removed ones leave at once, before the new list is loaded
  const products = data?.filter((x) => ids.includes(x.id));

  const renderProducts = () => {
    if (isError && !isFetching)
      return (
        <LoadError
          message="Your favourites didn't load"
          onRetry={refetch}
        />
      );

    if (ids.length === 0 || products?.length === 0)
      return (
        <>
          <Typography color="text.secondary">
            Press the heart on a product to keep it here.
          </Typography>
          <Button
            component={Link}
            to="/catalog"
            variant="contained"
            size="large"
            sx={{ mt: 3 }}
          >
            Shop the gear
          </Button>
        </>
      );

    return <ProductList products={products} />;
  };

  return (
    <>
      <Typography
        variant="h2"
        component="h1"
        sx={{ mb: { xs: 3, md: 5 } }}
      >
        Your favourites
      </Typography>
      {renderProducts()}
    </>
  );
}
