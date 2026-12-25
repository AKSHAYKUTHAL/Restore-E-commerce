import { RateReviewOutlined } from "@mui/icons-material";
import { Box, Button, Paper, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import type { IOrder } from "../../app/models/order";
import OrderLine from "../../app/shared/components/OrderLine";
import OrderTotals from "../../app/shared/components/OrderTotals";

type Props = {
  order: IOrder;
  title?: string;
};

/** What was ordered and what it cost, shown on the confirmation and order pages. */
export default function OrderItems({
  order,
  title = "What you ordered",
}: Props) {
  // Once it has arrived, the customer knows what they think of it
  const canReview = order.orderStatus === "Delivered";

  return (
    <Paper
      elevation={0}
      sx={{ p: 3, borderRadius: 3 }}
    >
      <Typography
        variant="h5"
        component="h2"
      >
        {title}
      </Typography>
      <Box
        component="ul"
        sx={{ listStyle: "none", p: 0, my: 2 }}
      >
        {order.orderItems.map((item) => (
          <OrderLine
            key={item.productId}
            item={item}
            action={
              canReview && (
                <Button
                  component={Link}
                  to={`/catalog/${item.productId}#write-review`}
                  size="small"
                  startIcon={<RateReviewOutlined />}
                  sx={{ mt: 0.5, ml: -0.75 }}
                >
                  Write a review
                </Button>
              )
            }
          />
        ))}
      </Box>
      <OrderTotals
        subtotal={order.subtotal}
        discount={order.discount}
        deliveryFee={order.deliveryFee}
        total={order.total}
        voucher={order.promotionCode}
      />
    </Paper>
  );
}
