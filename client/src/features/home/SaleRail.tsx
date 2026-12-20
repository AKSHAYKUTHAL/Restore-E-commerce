import { Button, Typography } from "@mui/material";
import { useCallback } from "react";
import { Link } from "react-router-dom";
import { useOpenCatalog } from "../../lib/hooks/useOpenCatalog";
import { useFetchProductsQuery } from "../catalog/catalogApi";
import ProductRail from "../catalog/ProductRail";
import Countdown from "./Countdown";

const onSale = {
  orderBy: "endingSoon",
  types: [],
  brands: [],
  onSale: true,
  onePerModel: true,
  pageNumber: 1,
  pageSize: 8,
};

export default function SaleRail() {
  const { data, refetch } = useFetchProductsQuery(onSale);
  const openCatalog = useOpenCatalog();
  const handleEnd = useCallback(() => void refetch(), [refetch]);

  // The shop can also have no sales at all, so there is nothing to show while loading
  if (!data?.items.length) return null;

  const firstEnd = data.items[0].saleEnd;

  return (
    <ProductRail
      title="On sale now"
      products={data.items}
      note={
        firstEnd && (
          <Typography sx={{ mt: 1 }}>
            The first sale ends in{" "}
            <Countdown
              key={firstEnd}
              until={firstEnd}
              onEnd={handleEnd}
            />
          </Typography>
        )
      }
      action={
        <Button
          component={Link}
          to="/catalog"
          viewTransition
          color="inherit"
          variant="outlined"
          onClick={() => openCatalog({ onSale: true })}
        >
          See all {data.pagination.totalCount}
        </Button>
      }
    />
  );
}
