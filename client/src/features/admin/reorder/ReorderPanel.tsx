import { FileDownload } from "@mui/icons-material";
import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { ReorderList, ReorderProduct } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import StockLabel from "../../../app/shared/components/StockLabel";
import { downloadCsv } from "../../../lib/csv";
import { countProducts } from "../../../lib/productChanges";
import { formatMoney } from "../../../lib/salesFormat";
import { toDollars } from "../../../lib/util";
import { findProduct, nameLink, panelTable } from "../analytics/listStyles";
import Panel from "../components/Panel";

type Props = {
  list: ReorderList;
};

type Line = ReorderProduct & { text: string; isValid: boolean; count: number };

// Phones show the product, its stock and the amount to order
const fromTablet = { display: { xs: "none", md: "table-cell" } };

const toSheet = (lines: Line[], days: number) => [
  [
    "ID",
    "Product",
    "Brand",
    "Type",
    "In stock",
    "Low-stock level",
    `Sold in ${days} days`,
    "To order",
    "Cost price",
    "Total cost",
  ],
  ...lines.map((x) => [
    String(x.productId),
    x.name,
    x.brand,
    x.type,
    String(x.quantityInStock),
    String(x.lowStockLevel),
    String(x.recentlySold),
    String(x.count),
    toDollars(x.costPrice),
    x.costPrice === null ? "" : toDollars(x.costPrice * x.count),
  ]),
];

/** The suggested amounts can be changed. They are only used here and in the download. */
export default function ReorderPanel({ list: { products, days } }: Props) {
  // Only what was typed, so the other suggestions stay up to date
  const [typed, setTyped] = useState<Record<number, string>>({});

  if (products.length === 0)
    return (
      <Panel title="Nothing to order">
        <Typography color="text.secondary">
          Every product has more in stock than its low-stock level.
        </Typography>
      </Panel>
    );

  const lines = products.map((product): Line => {
    const text = typed[product.productId] ?? String(product.toOrder);
    const isValid = /^\d{0,4}$/.test(text.trim());
    return { ...product, text, isValid, count: isValid ? Number(text) : 0 };
  });
  const ordered = lines.filter((x) => x.count > 0);
  const items = ordered.reduce((sum, x) => sum + x.count, 0);
  const cost = ordered.reduce((sum, x) => sum + (x.costPrice ?? 0) * x.count, 0);
  const withoutCost = ordered.filter((x) => x.costPrice === null).length;

  return (
    <Panel
      title={`${items} ${items === 1 ? "item" : "items"} for ${formatMoney(cost)}`}
      description={
        withoutCost > 0
          ? `Not counting the cost of ${countProducts(withoutCost)} without a cost price.`
          : undefined
      }
      action={
        <Button
          variant="contained"
          startIcon={<FileDownload />}
          disabled={ordered.length === 0 || lines.some((x) => !x.isValid)}
          onClick={() =>
            downloadCsv(
              `reorder-${format(new Date(), "yyyy-MM-dd")}.csv`,
              toSheet(ordered, days),
            )
          }
        >
          Download list
        </Button>
      }
    >
      <Typography
        color="text.secondary"
        sx={{ mb: 2, maxWidth: "70ch" }}
      >
        These amounts are suggestions: enough to sell as much as in the last{" "}
        {days} days and still be above the low-stock level. You can change them
        before you download the list.
      </Typography>
      <TableContainer>
        <Table sx={panelTable}>
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell>Stock</TableCell>
              <TableCell
                align="right"
                sx={fromTablet}
              >
                Low at
              </TableCell>
              <TableCell
                align="right"
                sx={fromTablet}
              >
                Sold in {days} days
              </TableCell>
              <TableCell>To order</TableCell>
              <TableCell
                align="right"
                sx={fromTablet}
              >
                Cost
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line) => (
              <TableRow key={line.productId}>
                <TableCell>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Box sx={{ display: { xs: "none", sm: "block" } }}>
                      <ProductPhoto
                        src={line.pictureUrl}
                        size={48}
                      />
                    </Box>
                    <div>
                      <Typography
                        component={Link}
                        to={findProduct(line.name)}
                        sx={nameLink}
                      >
                        {line.name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        {line.brand}, {line.type}
                      </Typography>
                    </div>
                  </Box>
                </TableCell>
                <TableCell>
                  <StockLabel
                    stock={line.quantityInStock}
                    lowLevel={line.lowStockLevel}
                  />
                </TableCell>
                <TableCell
                  align="right"
                  sx={fromTablet}
                >
                  {line.lowStockLevel}
                </TableCell>
                <TableCell
                  align="right"
                  sx={fromTablet}
                >
                  {line.recentlySold}
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    value={line.text}
                    onChange={(e) =>
                      setTyped({ ...typed, [line.productId]: e.target.value })
                    }
                    error={!line.isValid}
                    helperText={line.isValid ? undefined : "Whole number"}
                    slotProps={{
                      htmlInput: {
                        "aria-label": `Amount of ${line.name} to order`,
                        inputMode: "numeric",
                      },
                      formHelperText: { sx: { mx: 0.5 } },
                    }}
                    sx={{ width: 84 }}
                  />
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    ...fromTablet,
                    fontWeight: line.costPrice === null ? undefined : 700,
                  }}
                >
                  {line.costPrice === null
                    ? "No cost price"
                    : formatMoney(line.costPrice * line.count)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Panel>
  );
}
