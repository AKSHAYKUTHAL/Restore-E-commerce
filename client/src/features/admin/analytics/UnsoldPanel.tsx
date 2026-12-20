import { Box, Typography } from "@mui/material";
import { format } from "date-fns";
import { useState } from "react";
import type { UnsoldProduct } from "../../../app/models/admin";
import { countProducts } from "../../../lib/productChanges";
import { formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import ProductLine from "./ProductLine";
import ShowMore from "./ShowMore";

type Props = {
  products: UnsoldProduct[];
};

const SHORT_LIST = 6;

export default function UnsoldPanel({ products }: Props) {
  const [showAll, setShowAll] = useState(false);
  const withCost = products.filter((x) => x.tiedUp !== null);
  const tiedUp = withCost.reduce((sum, x) => sum + x.tiedUp!, 0);

  return (
    <Panel
      title="Not sold in this period"
      description="In stock, but nobody bought them. The amounts are what that stock cost you."
      action={
        withCost.length > 0 && (
          <Box sx={{ textAlign: { sm: "right" } }}>
            <Typography
              sx={{ fontSize: "1.6rem", fontWeight: 700, lineHeight: 1.2 }}
            >
              {formatMoney(tiedUp)}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              tied up in {countProducts(withCost.length)}
            </Typography>
          </Box>
        )
      }
    >
      {products.length === 0 && (
        <Typography color="text.secondary">
          Every product in stock was sold at least once.
        </Typography>
      )}
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          p: 0,
          m: 0,
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
          },
          columnGap: 6,
        }}
      >
        {(showAll ? products : products.slice(0, SHORT_LIST)).map((item) => (
          <ProductLine
            key={item.productId}
            name={item.name}
            photo={item.pictureUrl}
            note={`${item.quantityInStock} in stock, ${
              item.lastSold
                ? `last sold ${format(item.lastSold, "d MMM yyyy")}`
                : "never sold"
            }`}
          >
            <Typography
              color={item.tiedUp === null ? "text.secondary" : "text.primary"}
              sx={{ fontWeight: 700, whiteSpace: "nowrap" }}
            >
              {item.tiedUp === null ? "No cost price" : formatMoney(item.tiedUp)}
            </Typography>
          </ProductLine>
        ))}
      </Box>
      {products.length > SHORT_LIST && (
        <ShowMore
          total={products.length}
          isOpen={showAll}
          onToggle={() => setShowAll(!showAll)}
        />
      )}
    </Panel>
  );
}
