import { Add, Remove } from "@mui/icons-material";
import {
  Box,
  Button,
  Grid2,
  IconButton,
  Skeleton,
  Typography,
} from "@mui/material";
import { useRef, useState, type PointerEvent } from "react";
import { useLocation, useParams } from "react-router-dom";
import { setCartOpen } from "../../app/layout/uiSlice";
import type { IProduct } from "../../app/models/product";
import StockLabel from "../../app/shared/components/StockLabel";
import { useAppDispatch } from "../../app/store/store";
import { flyToCart } from "../../lib/flyToCart";
import { getLimitMessage } from "../../lib/stock";
import { currencyFormat } from "../../lib/util";
import {
  useAddCartItemMutation,
  useFetchCartQuery,
  useRemoveCartItemMutation,
} from "../cart/cartApi";
import {
  useFetchProductDetailsQuery,
  useFetchProductsQuery,
} from "./catalogApi";
import ProductCard from "./ProductCard";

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
      {/* Keyed so the chosen quantity resets on the next product */}
      <Product
        key={product.id}
        product={product}
      />
      <RelatedProducts product={product} />
    </>
  );
}

function Product({ product }: { product: IProduct }) {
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
            src={product.pictureUrl}
            alt={product.name}
            style={{ viewTransitionName: "product-image" }}
          />
        </div>
      </Grid2>

      <Grid2 size={{ xs: 12, md: 6 }}>
        <Typography
          variant="h2"
          component="h1"
        >
          {product.name}
        </Typography>
        <Typography sx={{ mt: 2.5, fontSize: "1.6rem", fontWeight: 600 }}>
          {currencyFormat(product.price)}
        </Typography>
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

        {inCart > 0 ? (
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
                disabled={isUpdating}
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

function RelatedProducts({ product }: { product: IProduct }) {
  const { data } = useFetchProductsQuery({
    orderBy: "name",
    types: [product.type],
    brands: [],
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
