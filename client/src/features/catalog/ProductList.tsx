import { Box } from "@mui/material";
import type { IProduct } from "../../app/models/product";
import ProductCard from "./ProductCard";
import ProductCardSkeleton from "./ProductCardSkeleton";

type Props = {
  // Undefined while the first page is loading
  products?: IProduct[];
};

export default function ProductList({ products }: Props) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(auto-fill, minmax(230px, 1fr))",
        },
        gap: { xs: "28px 14px", md: "44px 28px" },
      }}
    >
      {products
        ? products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))
        : Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
    </Box>
  );
}
