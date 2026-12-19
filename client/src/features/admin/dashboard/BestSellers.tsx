import { Box, Paper, Typography, useTheme } from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { BestSeller } from "../../../app/models/admin";
import ChoiceChips from "../../../app/shared/components/ChoiceChips";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { formatMoney } from "../../../lib/salesFormat";
import { chartColors } from "./chartColors";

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
  const { palette } = useTheme();
  const [measure, setMeasure] = useState<Measure>("sales");
  const products = measure === "sales" ? byMoney : byQuantity;
  const largest = Math.max(...products.map((x) => x[measure]), 1);

  return (
    <Paper
      elevation={0}
      component="section"
      sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          mb: 2,
        }}
      >
        <Typography
          variant="h5"
          component="h2"
        >
          Best sellers
        </Typography>
        <ChoiceChips
          label="Rank best sellers"
          value={measure}
          options={measures}
          onChange={setMeasure}
        />
      </Box>

      {products.length === 0 && (
        <Typography color="text.secondary">
          Nothing was sold in this period.
        </Typography>
      )}

      <Box
        component="ol"
        sx={{ listStyle: "none", p: 0, m: 0 }}
      >
        {products.map((product) => (
          <Box
            component="li"
            key={product.productId}
            sx={{ display: "flex", alignItems: "center", gap: 2, py: 1.25 }}
          >
            <ProductPhoto
              src={product.pictureUrl}
              size={48}
            />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                  mb: 0.75,
                }}
              >
                <Typography
                  component={Link}
                  to={`/admin/products?search=${encodeURIComponent(product.name)}`}
                  noWrap
                  sx={{
                    color: "inherit",
                    fontWeight: 600,
                    textDecoration: "none",
                    "&:hover": { textDecoration: "underline" },
                  }}
                >
                  {product.name}
                </Typography>
                <Typography sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                  {measure === "sales"
                    ? formatMoney(product.sales)
                    : `${product.quantity} sold`}
                </Typography>
              </Box>
              <Box
                sx={{
                  height: 8,
                  minWidth: 2,
                  borderRadius: "0 4px 4px 0",
                  bgcolor: chartColors[palette.mode].sales,
                }}
                style={{ width: `${(product[measure] / largest) * 100}%` }}
              />
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
