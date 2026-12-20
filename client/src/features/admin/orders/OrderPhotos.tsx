import { Box, Typography } from "@mui/material";
import type { IOrderItem } from "../../../app/models/order";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";

const MAX_PHOTOS = 3;

/** The first products of an order, partly over each other. */
export default function OrderPhotos({ items }: { items: IOrderItem[] }) {
  const hidden = items.length - MAX_PHOTOS;

  return (
    <Box sx={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
      {items.slice(0, MAX_PHOTOS).map((item, index) => (
        <Box
          key={item.productId}
          title={item.name}
          sx={{
            ml: index ? -1.5 : 0,
            border: 2,
            borderColor: "background.paper",
            borderRadius: 2,
            bgcolor: "background.paper",
          }}
        >
          <ProductPhoto
            src={item.pictureUrl}
            size={40}
          />
        </Box>
      ))}
      {hidden > 0 && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ ml: 0.75, fontWeight: 700 }}
        >
          +{hidden}
        </Typography>
      )}
    </Box>
  );
}
