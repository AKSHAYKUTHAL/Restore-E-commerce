import { ArrowBack, ArrowForward } from "@mui/icons-material";
import { Box, IconButton, Typography } from "@mui/material";
import { useRef, type ReactNode } from "react";
import type { IProduct } from "../../app/models/product";
import ProductCard from "./ProductCard";
import ProductCardSkeleton from "./ProductCardSkeleton";

type Props = {
  title: string;
  // Next to the title, such as a countdown
  note?: ReactNode;
  action?: ReactNode;
  // Undefined while loading
  products?: IProduct[];
};

// From this many on, they are in a row that scrolls
const MIN_FOR_RAIL = 4;

/** A row of products. A few of them get large cards, so the row is never half empty. */
export default function ProductRail({ title, note, action, products }: Props) {
  const rail = useRef<HTMLDivElement>(null);

  if (products?.length === 0) return null;

  const isShort = !!products && products.length < MIN_FOR_RAIL;
  const scroll = (direction: 1 | -1) =>
    rail.current?.scrollBy({
      left: direction * rail.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  const cards = products?.map((product) => (
    <ProductCard
      key={product.id}
      product={product}
      morph={false}
    />
  ));

  return (
    <section>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "end",
          gap: 1.5,
          mb: 3,
        }}
      >
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h2">{title}</Typography>
          {note}
        </Box>
        {action}
        {!isShort && (
          <Box sx={{ display: { xs: "none", sm: "block" } }}>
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
        )}
      </Box>
      {isShort ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: `repeat(${Math.max(products.length, 2)}, minmax(0, 1fr))`,
            },
            gap: 3,
            "--photo-ratio": "4 / 3",
          }}
        >
          {cards}
        </Box>
      ) : (
        <div
          className="rail"
          ref={rail}
        >
          {cards ??
            Array.from({ length: 5 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}
    </section>
  );
}
