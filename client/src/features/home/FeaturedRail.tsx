import { useFetchHomeProductsQuery } from "../catalog/catalogApi";
import ProductRail from "../catalog/ProductRail";

export default function FeaturedRail() {
  const { data, isLoading } = useFetchHomeProductsQuery();

  if (!isLoading && !data) return null;

  return (
    <ProductRail
      title={data?.isChosen ? "Our favourites" : "Top of the range"}
      products={data?.products}
    />
  );
}
