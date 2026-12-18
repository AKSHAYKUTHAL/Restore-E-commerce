import { ArrowBack, ArrowForward } from "@mui/icons-material";
import { Box, IconButton, Typography } from "@mui/material";
import { useRef } from "react";
import { useFetchProductsQuery } from "../catalog/catalogApi";
import ProductCard from "../catalog/ProductCard";
import ProductCardSkeleton from "../catalog/ProductCardSkeleton";

const topOfTheRange = {
  orderBy: "priceDesc",
  types: [],
  brands: [],
  pageNumber: 1,
  pageSize: 8,
};

export default function FeaturedRail() {
  const { data, isLoading } = useFetchProductsQuery(topOfTheRange);
  const rail = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) =>
    rail.current?.scrollBy({
      left: direction * rail.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  if (!isLoading && !data?.items.length) return null;

  return (
    <section>
      <Box sx={{ display: "flex", alignItems: "end", mb: 3 }}>
        <Typography
          variant="h2"
          sx={{ flexGrow: 1 }}
        >
          Top of the range
        </Typography>
        <IconButton
          aria-label="Previous products"
          onClick={() => scroll(-1)}
        >
          <ArrowBack />
        </IconButton>
        <IconButton
          aria-label="Next products"
          onClick={() => scroll(1)}
        >
          <ArrowForward />
        </IconButton>
      </Box>
      <div
        className="rail"
        ref={rail}
      >
        {data
          ? data.items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))
          : Array.from({ length: 5 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
      </div>
    </section>
  );
}
