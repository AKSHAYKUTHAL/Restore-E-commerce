import { Box, Grid2, Skeleton, Typography } from "@mui/material";
import { useLocation, useParams } from "react-router-dom";
import type { IProduct } from "../../app/models/product";
import {
  useFetchLookQuery,
  useFetchProductDetailsQuery,
  useFetchProductsQuery,
} from "./catalogApi";
import ProductInfo from "./ProductInfo";
import ReviewsSection from "../reviews/ReviewsSection";
import ProductRail from "./ProductRail";

export default function ProductDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const productId = Number(id);
  const { data, isError } = useFetchProductDetailsQuery(productId);

  // Cards pass their product along, so the page appears without a loading step
  const passed = (state as { product?: IProduct } | null)?.product;
  const product = [data, passed].find((x) => x?.id === productId);

  if (!product)
    return isError ? (
      <Typography variant="h4">This product didn't load</Typography>
    ) : (
      <Grid2
        container
        spacing={{ xs: 4, md: 8 }}
      >
        <Grid2 size={{ xs: 12, md: 6 }}>
          <Skeleton
            variant="rounded"
            sx={{ aspectRatio: "1", height: "auto", borderRadius: "26px" }}
          />
        </Grid2>
        <Grid2 size={{ xs: 12, md: 6 }}>
          <Skeleton height={90} />
          <Skeleton width="30%" />
        </Grid2>
      </Grid2>
    );

  return (
    <>
      {/* Keyed so the chosen quantity and photo reset on the next product */}
      <ProductInfo
        key={product.id}
        product={product}
      />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: { xs: 8, md: 11 },
          mt: { xs: 8, md: 13 },
        }}
      >
        <ReviewsSection
          key={product.id}
          product={product}
        />
        <Look product={product} />
        <RelatedProducts product={product} />
      </Box>
    </>
  );
}

/** One product of every other type, to wear or ride with this one. */
function Look({ product }: { product: IProduct }) {
  const { currentData } = useFetchLookQuery(product.id);

  return (
    <ProductRail
      title="Complete the look"
      products={currentData ?? []}
    />
  );
}

function RelatedProducts({ product }: { product: IProduct }) {
  const { data } = useFetchProductsQuery({
    orderBy: "name",
    types: [product.type],
    brands: [],
    onSale: false,
    onePerModel: true,
    pageNumber: 1,
    pageSize: 9,
  });
  // Its other colours are above already
  const colours = product.colours?.map((x) => x.id) ?? [];
  const related =
    data?.items.filter((x) => x.id !== product.id && !colours.includes(x.id)) ??
    [];

  return (
    <ProductRail
      title={`More ${product.type.toLowerCase()}`}
      products={related}
    />
  );
}
