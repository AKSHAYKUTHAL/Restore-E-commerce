import {
  Box,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from "@mui/material";
import type { IAdminProduct } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import StatusLabel from "../../../app/shared/components/StatusLabel";
import StockLabel from "../../../app/shared/components/StockLabel";
import { describeStatus, getCurrentPrice } from "../../../lib/merchandising";
import { currencyFormat } from "../../../lib/util";
import { listTable } from "../components/listTable";
import CostEditor from "./CostEditor";
import PriceEditor from "./PriceEditor";
import ProductMenu, { type ProductActions } from "./ProductMenu";
import StockEditor from "./StockEditor";

type Props = {
  products: IAdminProduct[];
  orderBy: string;
  // Can include products of other pages
  selected: number[];
  onSelect: (ids: number[]) => void;
  onSort: (orderBy: string) => void;
  actions: ProductActions;
};

export default function ProductTable({
  products,
  orderBy,
  selected,
  onSelect,
  onSort,
  actions,
}: Props) {
  const pageIds = products.map((x) => x.id);
  const tickedHere = pageIds.filter((id) => selected.includes(id)).length;
  const isPageTicked = tickedHere === pageIds.length;

  const tick = (ids: number[], isTicked: boolean) => {
    const others = selected.filter((id) => !ids.includes(id));
    onSelect(isTicked ? [...others, ...ids] : others);
  };

  const renderSortLabel = (label: string, key: string) => {
    const isDescending = orderBy === `${key}Desc`;
    const isActive = isDescending || orderBy === key;
    return (
      <TableSortLabel
        active={isActive}
        direction={isDescending ? "desc" : "asc"}
        onClick={() =>
          onSort(isActive && !isDescending ? `${key}Desc` : key)
        }
      >
        {label}
      </TableSortLabel>
    );
  };

  return (
    <TableContainer>
      <Table
        sx={listTable}
      >
        <TableHead>
          <TableRow>
            <TableCell padding="checkbox">
              <Checkbox
                checked={isPageTicked}
                indeterminate={tickedHere > 0 && !isPageTicked}
                onChange={() => tick(pageIds, !isPageTicked)}
                inputProps={{
                  "aria-label": "Select every product on this page",
                }}
              />
            </TableCell>
            <TableCell>{renderSortLabel("Product", "name")}</TableCell>
            <TableCell
              align="right"
            >
              {renderSortLabel("Price", "price")}
            </TableCell>
            <TableCell
              align="right"
            >
              Cost
            </TableCell>
            <TableCell
              align="right"
            >
              Profit
            </TableCell>
            <TableCell>{renderSortLabel("Stock", "stock")}</TableCell>
            <TableCell aria-label="Actions" />
          </TableRow>
        </TableHead>
        <TableBody>
          {products.map((product) => {
            const { id, name, price, costPrice, isDeleted } = product;
            const currentPrice = getCurrentPrice(product);
            const profit = costPrice === null ? null : currentPrice - costPrice;

            return (
              <TableRow
                key={id}
                selected={selected.includes(id)}
              >
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={selected.includes(id)}
                    onChange={(e) => tick([id], e.target.checked)}
                    inputProps={{ "aria-label": `Select ${name}` }}
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <ProductPhoto
                      src={product.pictureUrl}
                      size={44}
                    />
                    <div>
                      <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                        {name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        {product.brand}, {product.type}
                      </Typography>
                      {product.status !== "Live" && (
                        <StatusLabel
                          color={
                            product.status === "Draft" ? "neutral" : "info"
                          }
                          label={describeStatus(
                            product.status,
                            product.publishAt,
                          )}
                          sx={{ mt: 0.5 }}
                        />
                      )}
                    </div>
                  </Box>
                </TableCell>
                <TableCell
                  align="right"
                >
                  {isDeleted ? (
                    currencyFormat(price)
                  ) : (
                    <PriceEditor product={product} />
                  )}
                </TableCell>
                <TableCell
                  align="right"
                >
                  {isDeleted ? (
                    costPrice !== null && currencyFormat(costPrice)
                  ) : (
                    <CostEditor product={product} />
                  )}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    ...(profit !== null && profit < 0 && { color: "error.main" }),
                  }}
                >
                  {profit !== null && `${Math.round((profit / currentPrice) * 100)}%`}
                </TableCell>
                <TableCell>
                  {isDeleted ? (
                    <StockLabel stock={product.quantityInStock} />
                  ) : (
                    <StockEditor product={product} />
                  )}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ whiteSpace: "nowrap" }}
                >
                  <ProductMenu
                    product={product}
                    actions={actions}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
