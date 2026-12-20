import { Box, Button, Typography } from "@mui/material";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { BestSeller } from "../../../app/models/admin";
import ChoiceChips from "../../../app/shared/components/ChoiceChips";
import { formatMoney } from "../../../lib/salesFormat";
import Panel from "../components/Panel";
import { findProduct } from "./listStyles";
import SalesBar from "./SalesBar";

type Props = {
  byMoney: BestSeller[];
  byQuantity: BestSeller[];
};

type Measure = "sales" | "quantity";

const measures: { value: Measure; label: string }[] = [
  { value: "sales", label: "By money" },
  { value: "quantity", label: "By quantity" },
];

export default function BestSellers({ byMoney, byQuantity }: Props) {
  const { search } = useLocation();
  const [measure, setMeasure] = useState<Measure>("sales");
  const products = measure === "sales" ? byMoney : byQuantity;
  const largest = Math.max(...products.map((x) => x[measure]), 1);

  return (
    <Panel
      title="Best sellers"
      action={
        <ChoiceChips
          label="Rank best sellers"
          value={measure}
          options={measures}
          onChange={setMeasure}
        />
      }
    >
      {products.length === 0 ? (
        <Typography color="text.secondary">
          Nothing was sold in this period.
        </Typography>
      ) : (
        <>
          <Box
            component="ol"
            sx={{ listStyle: "none", p: 0, m: 0 }}
          >
            {products.map((product) => (
              <SalesBar
                key={product.productId}
                name={product.name}
                to={findProduct(product.name)}
                photo={product.pictureUrl}
                value={
                  measure === "sales"
                    ? formatMoney(product.sales)
                    : `${product.quantity} sold`
                }
                share={product[measure] / largest}
              />
            ))}
          </Box>
          <Button
            component={Link}
            // Keeps the chosen period
            to={{ pathname: "/admin/sales", search }}
            color="inherit"
            variant="outlined"
            sx={{ mt: 1.5 }}
          >
            See all products sold
          </Button>
        </>
      )}
    </Panel>
  );
}
