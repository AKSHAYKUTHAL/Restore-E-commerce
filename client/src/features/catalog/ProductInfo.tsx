import { Add, Remove } from "@mui/icons-material";
import {
  Box,
  Button,
  ButtonBase,
  Grid2,
  IconButton,
  Typography,
} from "@mui/material";
import { useRef, useState, type PointerEvent } from "react";
import { setCartOpen } from "../../app/layout/uiSlice";
import type { IProduct } from "../../app/models/product";
import PriceLabel from "../../app/shared/components/PriceLabel";
import SaleChip from "../../app/shared/components/SaleChip";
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
  const [shownPhoto, setShownPhoto] = useState(product.pictureUrl);

  const photos = [product.pictureUrl, ...product.morePhotos];
  // The chosen one can be gone after an admin changed the photos
  const mainPhoto = photos.includes(shownPhoto) ? shownPhoto : photos[0];

  const inCart =
    cart?.items.find((x) => x.productId === product.id)?.quantity ?? 0;
  const stock = product.quantityInStock;
  const isUpdating = isAdding || isRemoving;

  const limitMessage = getLimitMessage(stock, inCart);

  const handleZoom = (event: PointerEvent<HTMLDivElement>) => {
    const { style } = event.currentTarget;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    style.setProperty("--mx", `${x}%`);
    style.setProperty("--my", `${y}%`);
  };

  const handleAdd = () => {
    flyToCart(photo.current);
    addCartItem({ product, quantity });
    setQuantity(1);
  };

  return (
    <Grid2
      container
      spacing={{ xs: 4, md: 8 }}
      alignItems="center"
    >
      <Grid2 size={{ xs: 12, md: 6 }}>
        <div
          className="zoom"
          onPointerMove={handleZoom}
        >
          <img
            ref={photo}
            src={mainPhoto}
            alt={product.name}
            style={{ viewTransitionName: "product-image" }}
          />
        </div>
        {photos.length > 1 && (
          <Box
            role="group"
            aria-label="Photos"
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
              gap: { xs: 1, sm: 1.5 },
              mt: 1.5,
            }}
          >
            {photos.map((url, index) => (
              <ButtonBase
                key={url}
                aria-label={`Photo ${index + 1} of ${photos.length}`}
                aria-pressed={url === mainPhoto}
                onClick={() => setShownPhoto(url)}
                sx={{
                  aspectRatio: "1",
                  overflow: "hidden",
                  borderRadius: 2,
                  border: 3,
                  borderColor:
                    url === mainPhoto ? "text.primary" : "transparent",
                  "& img": {
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  },
                }}
              >
                <img
                  src={url}
                  alt=""
                />
              </ButtonBase>
            ))}
          </Box>
        )}
      </Grid2>

      <Grid2 size={{ xs: 12, md: 6 }}>
        <Typography
          variant="h2"
          component="h1"
        >
          {product.name}
        </Typography>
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

        {inCart > 0 && !isPreview ? (
          <>
            <Typography
              variant="h6"
              component="h2"
              sx={{ mb: 1.25 }}
            >
              In your cart
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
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
                sx={{ flexGrow: 1, maxWidth: 380 }}
              >
                View cart
              </Button>
            </Box>
            <Typography
              role="status"
              color={inCart > stock ? "error" : "warning"}
              sx={{ mt: 2, minHeight: "1.5em", fontWeight: 700 }}
            >
              {limitMessage}
            </Typography>
          </>
        ) : (
          stock > 0 && (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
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
                sx={{ flexGrow: 1, maxWidth: 380 }}
              >
                Add to cart, {currencyFormat(product.price * quantity)}
              </Button>
            </Box>
          )
        )}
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
