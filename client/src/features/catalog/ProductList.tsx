import { Grid2 } from "@mui/material";
import type { IProduct } from "../../app/models/product";
import ProductCard from "./ProductCard";

type IProductList = {
  products: IProduct[];
};

export default function ProductList({ products }: IProductList) {
  return (
    <Grid2
      container
      spacing={3}
    >
      {products.map((product) => (
        <Grid2
          size={3}
          display="flex"
          key={product.id}
        >
          <ProductCard product={product} />
        </Grid2>
      ))}
    </Grid2>
  );
}
