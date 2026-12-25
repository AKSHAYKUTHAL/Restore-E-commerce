import { Add } from "@mui/icons-material";
import { Box, Chip, IconButton, Typography } from "@mui/material";
import { useRef, useState, type PointerEvent } from "react";
import { Link, useViewTransitionState } from "react-router-dom";
import type { IProduct } from "../../app/models/product";
import PriceLabel from "../../app/shared/components/PriceLabel";
import StarRating from "../../app/shared/components/StarRating";
import SaleChip from "../../app/shared/components/SaleChip";
import { flyToCart } from "../../lib/flyToCart";
import { getStockStatus } from "../../lib/stock";
import { useAddCartItemMutation, useFetchCartQuery } from "../cart/cartApi";
import ColourDots from "./ColourDots";
import FavouriteButton from "./FavouriteButton";

type Props = {
  product: IProduct;
  // Off where the page already shows a product photo that would clash
  morph?: boolean;
};

const MAX_TILT = 18;

export default function ProductCard({ product, morph = true }: Props) {
  const [addCartItem, { isLoading }] = useAddCartItemMutation();
  const card = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const url = `/catalog/${product.id}`;
  const isOpening = useViewTransitionState(url);
  const stock = product.quantityInStock;
  const status = getStockStatus(stock);
  const soldOut = stock <= 0;
  const { inCart } = useFetchCartQuery(undefined, {
    selectFromResult: ({ data }) => ({
      inCart:
        data?.items.find((x) => x.productId === product.id)?.quantity ?? 0,
    }),
  });
  const hasAll = !soldOut && inCart >= stock;

  const [isPointedAt, setIsPointedAt] = useState(false);
  const [peek, setPeek] = useState<string>();
  // Another colour, or else the second photo
  const shown = peek ?? (isPointedAt ? product.morePhotos[0] : undefined);

  // At most one, so the photo stays in sight
  const renderLabel = () => {
    if (soldOut)
      return (
        <Chip
          size="small"
          label={status.label}
          color="error"
          sx={{ fontWeight: 700 }}
        />
      );
    if (product.originalPrice)
      return (
        <SaleChip
          price={product.price}
          originalPrice={product.originalPrice}
        />
      );
    return (
      product.isNew && (
        <Chip
          size="small"
          label="New"
          sx={{ bgcolor: "var(--night)", color: "#fff", fontWeight: 700 }}
        />
      )
    );
  };
  const label = renderLabel();

  const handleTilt = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !card.current) return;
    const { style } = card.current;
    const box = card.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = Math.min((event.clientY - box.top) / box.width, 1);
    if (!isPointedAt) setIsPointedAt(true);
    style.setProperty("--ry", `${(x - 0.5) * MAX_TILT}deg`);
    style.setProperty("--rx", `${(0.5 - y) * MAX_TILT}deg`);
    style.setProperty("--mx", `${x * 100}%`);
    style.setProperty("--my", `${y * 100}%`);
  };

  const resetTilt = () => {
    setIsPointedAt(false);
    setPeek(undefined);
    card.current?.style.removeProperty("--rx");
    card.current?.style.removeProperty("--ry");
  };

  const handleAdd = () => {
    flyToCart(photo.current);
    addCartItem({ product, quantity: 1 });
  };

  return (
    <div
      ref={card}
      className={soldOut ? "card card--sold-out" : "card"}
      onPointerMove={handleTilt}
      onPointerLeave={resetTilt}
    >
      <FavouriteButton
        product={product}
        sx={{ position: "absolute", zIndex: 2, top: 8, right: 8 }}
      />
      <Link
        className="card__link"
        to={url}
        state={{ product }}
        viewTransition
      >
        <div className="card__photo">
          <img
            ref={photo}
            src={product.pictureUrl}
            alt=""
            loading="lazy"
            style={
              morph && isOpening
                ? { viewTransitionName: "product-image" }
                : undefined
            }
          />
          {shown && (
            <img
              key={shown}
              className="card__other"
              src={shown}
              alt=""
            />
          )}
          {label && (
            <Box sx={{ position: "absolute", zIndex: 1, top: 12, left: 12 }}>
              {label}
            </Box>
          )}
        </div>
        <Typography
          variant="h6"
          component="h3"
          sx={{ mt: 1.75, pr: 6, lineHeight: 1.25 }}
        >
          {product.name}
        </Typography>
      </Link>
      {product.colours && product.colours.length > 0 && (
        <Box sx={{ mt: 0.75 }}>
          <ColourDots
            colours={product.colours}
            currentId={product.id}
            onPeek={setPeek}
          />
        </Box>
      )}
      {product.rating && product.reviewCount ? (
        <Box sx={{ mt: 0.5 }}>
          <StarRating
            rating={product.rating}
            count={product.reviewCount}
          />
        </Box>
      ) : null}
      <Box sx={{ display: "flex", alignItems: "flex-end", mt: 0.5 }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography color="text.secondary">
            <PriceLabel
              price={product.price}
              originalPrice={product.originalPrice}
            />
          </Typography>
          {status.color === "warning" && !hasAll && (
            <Typography
              variant="body2"
              color="warning"
              sx={{ fontWeight: 700 }}
            >
              {status.label}
            </Typography>
          )}
        </Box>
        {!soldOut && (
          <IconButton
            aria-label={
              hasAll
                ? `All available ${product.name} are in your cart`
                : `Add ${product.name} to cart`
            }
            disabled={isLoading || hasAll}
            onClick={handleAdd}
            sx={{
              mt: -3,
              bgcolor: "var(--jacket)",
              color: "var(--night)",
              "&:hover": { bgcolor: "var(--jacket)", transform: "scale(1.1)" },
              "&.Mui-disabled": { bgcolor: "var(--jacket)", opacity: 0.6 },
              transition: "transform .2s",
            }}
          >
            <Add />
          </IconButton>
        )}
      </Box>
      {hasAll && (
        <Typography
          variant="body2"
          color="warning"
          sx={{ fontWeight: 700 }}
        >
          {stock === 1 ? "The last one is" : `All ${stock} are`} in your cart
        </Typography>
      )}
    </div>
  );
}
