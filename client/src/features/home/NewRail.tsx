import { Button } from "@mui/material";
import { Link } from "react-router-dom";
import { useOpenCatalog } from "../../lib/hooks/useOpenCatalog";
import { useFetchProductsQuery } from "../catalog/catalogApi";
import ProductRail from "../catalog/ProductRail";

const newest = {
  orderBy: "newest",
  types: [],
  brands: [],
  onSale: false,
  onePerModel: true,
  pageNumber: 1,
  pageSize: 8,
};

export default function NewRail() {
  const { data } = useFetchProductsQuery(newest);
  const openCatalog = useOpenCatalog();
  const products = data?.items.filter((x) => x.isNew) ?? [];

  return (
    <ProductRail
      title="Just landed"
      products={products}
      action={
        <Button
          component={Link}
          to="/catalog"
          viewTransition
          color="inherit"
          variant="outlined"
          onClick={() => openCatalog({ newest: true })}
        >
          See the newest
        </Button>
      }
    />
  );
}
