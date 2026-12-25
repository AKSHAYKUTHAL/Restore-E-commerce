import { Add, Remove } from "@mui/icons-material";
import { Box, Button, Grid2, IconButton, Typography } from "@mui/material";
import { useRef, useState } from "react";
import { setCartOpen } from "../../app/layout/uiSlice";
import type { IProduct } from "../../app/models/product";
import PriceLabel from "../../app/shared/components/PriceLabel";
import SaleChip from "../../app/shared/components/SaleChip";
import StarRating from "../../app/shared/components/StarRating";
import StockLabel from "../../app/shared/components/StockLabel";
import { useAppDispatch } from "../../app/store/store";
import { showMoment } from "../../lib/dates";
import { flyToCart } from "../../lib/flyToCart";
import { getLimitMessage } from "../../lib/stock";
import { currencyFormat } from "../../lib/util";
import {
  useAddCartItemMutation,
  useFetchCartQuery,
  useRemoveCartItemMutation,
} from "../cart/cartApi";
import ColourDots from "./ColourDots";
import DeliveryFacts from "./DeliveryFacts";
import FavouriteButton from "./FavouriteButton";
import PhotoGallery from "./PhotoGallery";
import StockAlertButton from "./StockAlertButton";

type Props = {
  product: IProduct;
  // Shows how it will look, without a way to order it
  isPreview?: boolean;
};

/** Photos, price and cart buttons of one product. */
export default function ProductInfo({ product, isPreview = false }: Props) {
  const dispatch = useAppDispatch();
  const [addCartItem, { isLoading: isAdding }] = useAddCartItemMutation();
  const [removeCartItem, { isLoading: isRemoving }] =
    useRemoveCartItemMutation();
  const { data: cart } = useFetchCartQuery();
  const photo = useRef<HTMLImageElement>(null);
  const [quantity, setQuantity] = useState(1);

  const inCart =
    cart?.items.find((x) => x.productId === product.id)?.quantity ?? 0;
  const stock = product.quantityInStock;
  const isUpdating = isAdding || isRemoving;

  const limitMessage = getLimitMessage(stock, inCart);

  const handleAdd = () => {
    flyToCart(photo.current);
    addCartItem({ product, quantity });
    setQuantity(1);
  };

  const renderBuying = () =>
    inCart > 0 && !isPreview ? (
      <>
        <Typography
          variant="h6"
          component="h2"
          sx={{ mb: 1.25 }}
        >
          In your cart
        </Typography>
        <Box sx={{ display: "flex", gap: { xs: 1.5, md: 2 } }}>
          {/* Changes the cart straight away */}
          <QuantityStepper
            label="Quantity in your cart"
            value={inCart}
            canDecrease={!isUpdating}
            canIncrease={!isUpdating && inCart < stock}
            onDecrease={() =>
              removeCartItem({ productId: product.id, quantity: 1 })
            }
            onIncrease={() => addCartItem({ product, quantity: 1 })}
          />
          <Button
            variant="contained"
            size="large"
            onClick={() => dispatch(setCartOpen(true))}
            sx={{
              flexGrow: 1,
              maxWidth: { sm: 380 },
              px: { xs: 1.5, sm: 4 },
              whiteSpace: "nowrap",
            }}
          >
            View cart
          </Button>
        </Box>
        <Typography
          role="status"
          color={inCart > stock ? "error" : "warning"}
          sx={{ mt: { xs: 0.5, md: 2 }, fontWeight: 700 }}
        >
          {limitMessage}
        </Typography>
      </>
    ) : (
      stock > 0 && (
        <Box sx={{ display: "flex", gap: { xs: 1.5, md: 2 } }}>
          <QuantityStepper
            label="Quantity"
            value={quantity}
            canDecrease={quantity > 1}
            canIncrease={quantity < stock}
            onDecrease={() => setQuantity((q) => q - 1)}
            onIncrease={() => setQuantity((q) => q + 1)}
          />
          <Button
            variant="contained"
            size="large"
            disabled={isUpdating || isPreview}
            onClick={handleAdd}
            sx={{
              flexGrow: 1,
              maxWidth: { sm: 380 },
              px: { xs: 1.5, sm: 4 },
              whiteSpace: "nowrap",
            }}
          >
            Add to cart, {currencyFormat(product.price * quantity)}
          </Button>
        </Box>
      )
    );

  return (
    <Grid2
      container
      spacing={{ xs: 4, md: 8 }}
      alignItems="center"
    >
      <Grid2 size={{ xs: 12, md: 6 }}>
        <PhotoGallery
          photos={[product.pictureUrl, ...product.morePhotos]}
          name={product.name}
          photoRef={photo}
        />
      </Grid2>

      <Grid2 size={{ xs: 12, md: 6 }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
          <Typography
            variant="h2"
            component="h1"
            sx={{ flexGrow: 1 }}
          >
            {product.name}
          </Typography>
          <FavouriteButton
            product={product}
            sx={{ mt: 0.5, border: "1px solid rgb(128 140 160 / .5)" }}
          />
        </Box>
        {!isPreview && product.rating && product.reviewCount ? (
          <Box
            component="a"
            href="#reviews"
            onClick={(event: React.MouseEvent) => {
              event.preventDefault();
              document
                .getElementById("reviews")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            sx={{
              display: "inline-flex",
              mt: 1,
              color: "inherit",
              textDecoration: "none",
              "&:hover span": { textDecoration: "underline" },
            }}
          >
            <StarRating
              rating={product.rating}
              count={product.reviewCount}
            />
          </Box>
        ) : null}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 1.5,
            mt: 2.5,
          }}
        >
          <Typography sx={{ fontSize: "1.6rem", fontWeight: 600 }}>
            <PriceLabel
              price={product.price}
              originalPrice={product.originalPrice}
            />
          </Typography>
          {product.originalPrice && (
            <SaleChip
              price={product.price}
              originalPrice={product.originalPrice}
            />
          )}
        </Box>
        {product.saleEnd && (
          <Typography sx={{ mt: 0.5, fontWeight: 600 }}>
            Sale ends {showMoment(product.saleEnd)}
          </Typography>
        )}
        <Typography
          color="text.secondary"
          sx={{ mt: 2.5, maxWidth: "58ch", lineHeight: 1.65 }}
        >
          {product.description}
        </Typography>

        {product.colours && product.colours.length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Typography sx={{ mb: 0.75 }}>
              Colour: <strong>{product.colour ?? "Other"}</strong>
            </Typography>
            <ColourDots
              colours={product.colours}
              currentId={product.id}
              size={30}
              max={20}
            />
          </Box>
        )}

        <Box
          component="dl"
          sx={{
            display: "grid",
            gridTemplateColumns: "auto 1fr",
            gap: "8px 28px",
            my: 3.5,
            "& dt": { color: "text.secondary" },
            "& dd": { m: 0, fontWeight: 600 },
          }}
        >
          <dt>Brand</dt>
          <dd>{product.brand}</dd>
          <dt>Type</dt>
          <dd>{product.type}</dd>
          <dt>Availability</dt>
          <dd>
            <StockLabel stock={stock} />
          </dd>
        </Box>

        {/* On phones it stays at the bottom of the screen until its place is reached */}
        {(stock > 0 || inCart > 0) && (
          <Box
            sx={{
              position: { xs: "sticky", md: "static" },
              zIndex: 2,
              bottom: 0,
              mx: { xs: "calc(var(--gutter) * -1)", md: 0 },
              px: { xs: "var(--gutter)", md: 0 },
              py: { xs: 1.5, md: 0 },
              bgcolor: "background.default",
              borderTop: { xs: 1, md: 0 },
              borderColor: "divider",
            }}
          >
            {renderBuying()}
          </Box>
        )}
        {stock <= 0 && inCart === 0 && !isPreview && (
          <StockAlertButton productId={product.id} />
        )}
        <DeliveryFacts />
      </Grid2>
    </Grid2>
  );
}

type QuantityStepperProps = {
  label: string;
  value: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
};

function QuantityStepper({
  label,
  value,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
}: QuantityStepperProps) {
  return (
    <Box
      role="group"
      aria-label={label}
      sx={{
        display: "flex",
        alignItems: "center",
        border: 1,
        borderColor: "divider",
        borderRadius: 999,
        minHeight: 54,
        px: 0.5,
      }}
    >
      <IconButton
        aria-label="One less"
        disabled={!canDecrease}
        onClick={onDecrease}
      >
        <Remove />
      </IconButton>
      <Typography
        aria-live="polite"
        sx={{ minWidth: 32, textAlign: "center", fontWeight: 700 }}
      >
        {value}
      </Typography>
      <IconButton
        aria-label="One more"
        disabled={!canIncrease}
        onClick={onIncrease}
      >
        <Add />
      </IconButton>
    </Box>
  );
}
