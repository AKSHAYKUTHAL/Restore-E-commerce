import { Box, Typography } from "@mui/material";
import PriceLabel from "./PriceLabel";
import ProductPhoto from "./ProductPhoto";

type Props = {
  item: {
    name: string;
    pictureUrl: string;
    price: number;
    // Only during a sale
    originalPrice?: number | null;
    quantity: number;
  };
  // A problem with this item, such as "Out of stock"
  problem?: string;
};

export default function OrderLine({ item, problem }: Props) {
  return (
    <Box
      component="li"
      sx={{ display: "flex", alignItems: "center", gap: 2, py: 1 }}
    >
      <ProductPhoto
        src={item.pictureUrl}
        size={64}
      />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>
          {item.name}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
        >
          Quantity {item.quantity}
        </Typography>
        {problem && (
          <Typography
            variant="body2"
            color="error"
            sx={{ fontWeight: 700 }}
          >
            {problem}
          </Typography>
        )}
      </Box>
      <Typography sx={{ fontWeight: 700, textAlign: "right" }}>
        <PriceLabel
          price={item.price * item.quantity}
          originalPrice={
            item.originalPrice && item.originalPrice * item.quantity
          }
        />
      </Typography>
    </Box>
  );
}
