import {
  ContentCopy,
  DeleteOutline,
  Edit,
  History,
  MoreVert,
  RestoreFromTrash,
  Storefront,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { IAdminProduct } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import StockLabel from "../../../app/shared/components/StockLabel";
import { describeStatus, getCurrentPrice } from "../../../lib/merchandising";
import { currencyFormat } from "../../../lib/util";
import CostEditor from "./CostEditor";
import PriceEditor from "./PriceEditor";
import StockEditor from "./StockEditor";

type Props = {
  products: IAdminProduct[];
  orderBy: string;
  // Can include products of other pages
  selected: number[];
  onSelect: (ids: number[]) => void;
  onSort: (orderBy: string) => void;
  onEdit: (product: IAdminProduct) => void;
  onDuplicate: (product: IAdminProduct) => void;
  onDelete: (product: IAdminProduct) => void;
  onHistory: (product: IAdminProduct) => void;
  onRestore: (product: IAdminProduct) => void;
  onStatus: (product: IAdminProduct, status: "Live" | "Draft") => void;
};

// Phones show the price below the name instead
const fromTablet = { display: { xs: "none", md: "table-cell" } };

export default function ProductTable({
  products,
  orderBy,
  selected,
  onSelect,
  onSort,
  onEdit,
  onDuplicate,
  onDelete,
  onHistory,
  onRestore,
  onStatus,
}: Props) {
  const [menu, setMenu] = useState<{
    anchor: HTMLElement;
    product: IAdminProduct;
  }>();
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

  const renderMenu = ({ anchor, product }: NonNullable<typeof menu>) => {
    const isLive = product.status === "Live";
    const items = [
      {
        label: isLive ? "Hide from the shop" : "Put in the shop now",
        icon: isLive ? VisibilityOff : Storefront,
        action: () => onStatus(product, isLive ? "Draft" : "Live"),
      },
      { label: "Stock history", icon: History, action: () => onHistory(product) },
      { label: "Duplicate", icon: ContentCopy, action: () => onDuplicate(product) },
      { label: "Delete", icon: DeleteOutline, action: () => onDelete(product) },
    ];

    return (
      <Menu
        open
        anchorEl={anchor}
        onClose={() => setMenu(undefined)}
      >
        <MenuItem
          component={Link}
          to={`/preview/${product.id}`}
        >
          <ListItemIcon>
            <Visibility fontSize="small" />
          </ListItemIcon>
          See as a customer
        </MenuItem>
        {items.map(({ label, icon: Icon, action }) => (
          <MenuItem
            key={label}
            onClick={() => {
              setMenu(undefined);
              action();
            }}
          >
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>
            {label}
          </MenuItem>
        ))}
      </Menu>
    );
  };

  return (
    <TableContainer>
      {menu && renderMenu(menu)}
      <Table
        sx={{
          "& td, & th": { borderColor: "divider", px: { xs: 1, sm: 2 } },
          "& tbody tr:last-child td": { border: 0 },
          "& tbody tr:hover": { bgcolor: "action.hover" },
        }}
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
              sx={fromTablet}
            >
              {renderSortLabel("Price", "price")}
            </TableCell>
            <TableCell
              align="right"
              sx={fromTablet}
            >
              Cost
            </TableCell>
            <TableCell
              align="right"
              sx={fromTablet}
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
                    <Box sx={{ display: { xs: "none", sm: "block" } }}>
                      <ProductPhoto
                        src={product.pictureUrl}
                        size={56}
                      />
                    </Box>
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
                        <Chip
                          size="small"
                          variant="outlined"
                          label={describeStatus(
                            product.status,
                            product.publishAt,
                          )}
                          sx={{ mt: 0.5, fontWeight: 700 }}
                        />
                      )}
                      <Box sx={{ display: { md: "none" } }}>
                        {isDeleted ? (
                          currencyFormat(price)
                        ) : (
                          <PriceEditor product={product} />
                        )}
                      </Box>
                    </div>
                  </Box>
                </TableCell>
                <TableCell
                  align="right"
                  sx={fromTablet}
                >
                  {isDeleted ? (
                    currencyFormat(price)
                  ) : (
                    <PriceEditor product={product} />
                  )}
                </TableCell>
                <TableCell
                  align="right"
                  sx={fromTablet}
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
                    ...fromTablet,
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
                <TableCell align="right">
                  {isDeleted ? (
                    <Button
                      color="inherit"
                      startIcon={<RestoreFromTrash />}
                      aria-label={`Restore ${name}`}
                      onClick={() => onRestore(product)}
                    >
                      Restore
                    </Button>
                  ) : (
                    <Box sx={{ whiteSpace: { sm: "nowrap" } }}>
                      <Tooltip title="Edit">
                        <IconButton
                          aria-label={`Edit ${name}`}
                          onClick={() => onEdit(product)}
                        >
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="More">
                        <IconButton
                          aria-label={`More for ${name}`}
                          aria-haspopup="menu"
                          onClick={(e) =>
                            setMenu({ anchor: e.currentTarget, product })
                          }
                        >
                          <MoreVert />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
