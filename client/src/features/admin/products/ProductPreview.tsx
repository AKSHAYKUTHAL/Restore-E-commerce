import { Box, Typography } from "@mui/material";
import type { IProduct } from "../../../app/models/product";
import ProductCard from "../../catalog/ProductCard";

type Props = {
  product: IProduct;
};

/** The shop's own product card, so this is exactly what shoppers will see. */
export default function ProductPreview({ product }: Props) {
  return (
    <section>
      <Typography
        variant="h6"
        component="h3"
        sx={{ mb: 1.5 }}
      >
        In the shop
      </Typography>
      {product.pictureUrl ? (
        <Box
          inert
          sx={{ maxWidth: 280 }}
        >
          <ProductCard
            product={product}
            morph={false}
          />
        </Box>
      ) : (
        <Typography color="text.secondary">
          Add a photo to see how it will look.
        </Typography>
      )}
    </section>
  );
}
