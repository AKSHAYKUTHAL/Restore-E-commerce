import { Box, Typography } from "@mui/material";
import { currencyFormat } from "../../../lib/util";

type Props = {
  item: { name: string; pictureUrl: string; price: number; quantity: number };
  // A problem with this item, such as "Out of stock"
  problem?: string;
};

export default function OrderLine({ item, problem }: Props) {
  return (
    <Box
      component="li"
      sx={{ display: "flex", alignItems: "center", gap: 2, py: 1 }}
    >
      <Box
        component="img"
        src={item.pictureUrl}
        alt=""
        sx={{
          width: 64,
          aspectRatio: "1",
          objectFit: "cover",
          borderRadius: 1.5,
        }}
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
      <Typography sx={{ fontWeight: 700 }}>
        {currencyFormat(item.price * item.quantity)}
      </Typography>
    </Box>
  );
}
