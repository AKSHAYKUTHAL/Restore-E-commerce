import { ArrowBack, ArrowForward } from "@mui/icons-material";
import { Box, IconButton, Typography } from "@mui/material";
import { useRef } from "react";
import { useFetchHomeProductsQuery } from "../catalog/catalogApi";
import ProductCard from "../catalog/ProductCard";
import ProductCardSkeleton from "../catalog/ProductCardSkeleton";

export default function FeaturedRail() {
  const { data, isLoading } = useFetchHomeProductsQuery();
  const rail = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) =>
    rail.current?.scrollBy({
      left: direction * rail.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  if (!isLoading && !data?.products.length) return null;

  return (
    <section>
      <Box sx={{ display: "flex", alignItems: "end", mb: 3 }}>
        <Typography
          variant="h2"
          sx={{ flexGrow: 1 }}
        >
          {data?.isChosen ? "Our favourites" : "Top of the range"}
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
          ? data.products.map((product) => (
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
