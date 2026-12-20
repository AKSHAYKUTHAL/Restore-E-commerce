import { Add, DeleteOutline, Remove } from "@mui/icons-material";
import { Box, IconButton, Typography } from "@mui/material";
import type { Item } from "../../app/models/cart";
import PriceLabel from "../../app/shared/components/PriceLabel";
import { getLimitMessage } from "../../lib/stock";
import { currencyFormat } from "../../lib/util";
import { useAddCartItemMutation, useRemoveCartItemMutation } from "./cartApi";

type Props = {
  item: Item;
};

export default function CartItem({ item }: Props) {
  const [removeCartItem, { isLoading: isRemoving }] =
    useRemoveCartItemMutation();
  const [addCartItem, { isLoading: isAdding }] = useAddCartItemMutation();
  const limitMessage = item.isUnavailable
    ? "This is no longer available. Please remove it from your cart."
    : getLimitMessage(item.quantityInStock, item.quantity);

  return (
    <Box
      sx={{
        display: "flex",
        gap: 2,
        py: 2.5,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Box
        component="img"
        src={item.pictureUrl}
        alt=""
        sx={{
          width: { xs: 84, sm: 96 },
          aspectRatio: "1",
          objectFit: "cover",
          borderRadius: 1,
        }}
      />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
          <Typography
            variant="h6"
            component="h3"
            sx={{ lineHeight: 1.25 }}
          >
            {item.name}
          </Typography>
          <Typography
            variant="h6"
            component="p"
            sx={{ lineHeight: 1.25 }}
          >
            {currencyFormat(item.price * item.quantity)}
          </Typography>
        </Box>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          <PriceLabel
            price={item.price}
            originalPrice={item.originalPrice}
          />{" "}
          each
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
          <IconButton
            size="small"
            aria-label={`Remove one ${item.name}`}
            disabled={isRemoving}
            onClick={() =>
              removeCartItem({ productId: item.productId, quantity: 1 })
            }
            sx={{ border: 1, borderColor: "divider" }}
          >
            <Remove fontSize="small" />
          </IconButton>
          <Typography
            sx={{ minWidth: 24, textAlign: "center", fontWeight: 700 }}
          >
            {item.quantity}
          </Typography>
          <IconButton
            size="small"
            aria-label={`Add one ${item.name}`}
            disabled={isAdding || item.quantity >= item.quantityInStock}
            onClick={() => addCartItem({ product: item, quantity: 1 })}
            sx={{ border: 1, borderColor: "divider" }}
          >
            <Add fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            aria-label={`Remove ${item.name} from cart`}
            disabled={isRemoving}
            onClick={() =>
              removeCartItem({
                productId: item.productId,
                quantity: item.quantity,
              })
            }
            sx={{ ml: "auto" }}
          >
            <DeleteOutline fontSize="small" />
          </IconButton>
        </Box>
        {limitMessage && (
          <Typography
            role="status"
            variant="body2"
            color={item.quantity > item.quantityInStock ? "error" : "warning"}
            sx={{ mt: 1, fontWeight: 700 }}
          >
            {limitMessage}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
