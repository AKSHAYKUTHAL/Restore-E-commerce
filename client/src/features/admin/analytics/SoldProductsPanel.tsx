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
  TableSortLabel,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Period, ProductSales } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { downloadCsv } from "../../../lib/csv";
import { formatMoney } from "../../../lib/salesFormat";
import { toDollars } from "../../../lib/util";
import Panel from "../components/Panel";
import { findProduct, nameLink, panelTable } from "./listStyles";
import ShowMore from "./ShowMore";

type Props = {
  products: ProductSales[];
  period: Period;
};

type SortKey = "name" | "quantity" | "sales" | "profit";

const SHORT_LIST = 10;

// Phones have no room for it
const fromTablet = { display: { xs: "none", sm: "table-cell" } };

const titles = [
  "ID",
  "Product",
  "Brand",
  "Type",
  "Sold",
  "Sales",
  "Profit",
  "Sold without cost price",
];

const toSheet = (products: ProductSales[]) => [
  titles,
  ...products.map((x) => [
    String(x.productId),
    x.name,
    x.brand,
    x.type,
    String(x.quantity),
    toDollars(x.sales),
    toDollars(x.profit),
    String(x.itemsWithoutCost),
  ]),
];

export default function SoldProductsPanel({ products, period }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; isDescending: boolean }>({
    key: "sales",
    isDescending: true,
  });
  const [showAll, setShowAll] = useState(false);

  const sorted = products.toSorted((a, b) => {
    const { key, isDescending } = sort;
    // Unknown profit comes last in both directions
    if (key === "profit" && (a.profit === null || b.profit === null))
      return Number(a.profit === null) - Number(b.profit === null);

    const order =
      key === "name" ? a.name.localeCompare(b.name) : a[key]! - b[key]!;
    return isDescending ? -order : order;
  });

  const changeSort = (key: SortKey) =>
    setSort({
      key,
      // Names start at A, and numbers at the largest
      isDescending: sort.key === key ? !sort.isDescending : key !== "name",
    });

  const renderTitle = (key: SortKey, label: string) => (
    <TableSortLabel
      active={sort.key === key}
      direction={sort.key === key && !sort.isDescending ? "asc" : "desc"}
      onClick={() => changeSort(key)}
    >
      {label}
    </TableSortLabel>
  );

  const renderTable = () => (
    <TableContainer>
      <Table sx={panelTable}>
        <TableHead>
          <TableRow>
            <TableCell>{renderTitle("name", "Product")}</TableCell>
            <TableCell align="right">
              {renderTitle("quantity", "Sold")}
            </TableCell>
            <TableCell align="right">{renderTitle("sales", "Sales")}</TableCell>
            <TableCell
              align="right"
              sx={fromTablet}
            >
              {renderTitle("profit", "Profit")}
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(showAll ? sorted : sorted.slice(0, SHORT_LIST)).map((item) => (
            <TableRow key={item.productId}>
              <TableCell>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box sx={{ display: { xs: "none", sm: "block" } }}>
                    <ProductPhoto
                      src={item.pictureUrl}
                      size={44}
                    />
                  </Box>
                  <div>
                    <Typography
                      component={Link}
                      to={findProduct(item.name)}
                      sx={nameLink}
                    >
                      {item.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {item.brand}, {item.type}
                    </Typography>
                  </div>
                </Box>
              </TableCell>
              <TableCell align="right">{item.quantity}</TableCell>
              <TableCell
                align="right"
                sx={{ fontWeight: 700 }}
              >
                {formatMoney(item.sales)}
              </TableCell>
              <TableCell
                align="right"
                sx={{
                  ...fromTablet,
                  ...(item.profit !== null &&
                    item.profit < 0 && { color: "error.main" }),
                }}
              >
                {item.profit === null ? "Not known" : formatMoney(item.profit)}
                {item.profit !== null && item.itemsWithoutCost > 0 && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {item.itemsWithoutCost} not counted, no cost price
                  </Typography>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Panel
      title="All products sold"
      action={
        <Button
          color="inherit"
          startIcon={<FileDownload />}
          disabled={products.length === 0}
          sx={{ ml: { xs: -2.75, sm: 0 }, mr: { sm: -2.75 } }}
          onClick={() =>
            downloadCsv(
              `sales-${period.from}-to-${period.to}.csv`,
              toSheet(sorted),
            )
          }
        >
          Download
        </Button>
      }
    >
      {products.length === 0 ? (
        <Typography color="text.secondary">
          Nothing was sold in this period.
        </Typography>
      ) : (
        renderTable()
      )}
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
