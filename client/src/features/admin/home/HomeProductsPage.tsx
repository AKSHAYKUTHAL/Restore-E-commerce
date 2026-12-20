import { Skeleton } from "@mui/material";
import LoadError from "../../../app/shared/components/LoadError";
import {
  useFetchAllProductsQuery,
  useFetchHomeProductsQuery,
} from "../adminApi";
import PageHeader from "../components/PageHeader";
import { allProducts } from "../products/allProducts";
import HomeProductsPanel from "./HomeProductsPanel";

const always = { refetchOnMountOrArgChange: true };

export default function HomeProductsPage() {
  const chosen = useFetchHomeProductsQuery(undefined, always);
  const all = useFetchAllProductsQuery(allProducts, always);

  const renderPanel = () => {
    // What is chosen is edited from here on, so it must be up to date first
    if (chosen.isFetching || all.isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={420}
          sx={{ borderRadius: 3 }}
        />
      );

    if (!chosen.data || !all.data || chosen.isError)
      return (
        <LoadError
          message="Your home page products didn't load"
          onRetry={() => {
            chosen.refetch();
            all.refetch();
          }}
        />
      );

    return (
      <HomeProductsPanel
        saved={chosen.data.map((x) => x.id)}
        products={all.data}
      />
    );
  };

  return (
    <>
      <PageHeader
        title="Home page"
        description="Choose the products customers see first, and their order."
      />
      {renderPanel()}
    </>
  );
}
