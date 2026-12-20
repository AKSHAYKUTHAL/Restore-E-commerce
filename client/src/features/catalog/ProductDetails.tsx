import { Box, Grid2, Skeleton, Typography } from "@mui/material";
import { useLocation, useParams } from "react-router-dom";
import type { IProduct } from "../../app/models/product";
import {
  useFetchProductDetailsQuery,
  useFetchProductsQuery,
} from "./catalogApi";
import ProductCard from "./ProductCard";
import ProductInfo from "./ProductInfo";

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
      <RelatedProducts product={product} />
    </>
  );
}

function RelatedProducts({ product }: { product: IProduct }) {
  const { data } = useFetchProductsQuery({
    orderBy: "name",
    types: [product.type],
    brands: [],
    onSale: false,
    pageNumber: 1,
    pageSize: 8,
  });
  const related = data?.items.filter((x) => x.id !== product.id) ?? [];

  if (related.length === 0) return null;

  return (
    <Box
      component="section"
      sx={{ mt: { xs: 9, md: 14 } }}
    >
      <Typography
        variant="h3"
        component="h2"
        sx={{ mb: 3 }}
      >
        More {product.type.toLowerCase()}
      </Typography>
      <div className="rail">
        {related.map((item) => (
          <ProductCard
            key={item.id}
            product={item}
            morph={false}
          />
        ))}
      </div>
    </Box>
  );
}
