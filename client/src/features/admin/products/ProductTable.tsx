import { DeleteOutline, Edit, RestoreFromTrash } from "@mui/icons-material";
import {
  Box,
  Button,
  IconButton,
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
import type { IAdminProduct } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import StockLabel from "../../../app/shared/components/StockLabel";
import { currencyFormat } from "../../../lib/util";
import CostEditor from "./CostEditor";
import PriceEditor from "./PriceEditor";
import StockEditor from "./StockEditor";

type Props = {
  products: IAdminProduct[];
  orderBy: string;
  onSort: (orderBy: string) => void;
  onEdit: (product: IAdminProduct) => void;
  onDelete: (product: IAdminProduct) => void;
  onRestore: (product: IAdminProduct) => void;
};

// Phones show the price below the name instead
const fromTablet = { display: { xs: "none", md: "table-cell" } };

export default function ProductTable({
  products,
  orderBy,
  onSort,
  onEdit,
  onDelete,
  onRestore,
}: Props) {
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
        sx={{
          "& td, & th": { borderColor: "divider", px: { xs: 1, sm: 2 } },
          "& tbody tr:last-child td": { border: 0 },
          "& tbody tr:hover": { bgcolor: "action.hover" },
        }}
      >
        <TableHead>
          <TableRow>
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
            const profit = costPrice === null ? null : price - costPrice;

            return (
              <TableRow key={id}>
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
                  {profit !== null && `${Math.round((profit / price) * 100)}%`}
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
                    <>
                      <Tooltip title="Edit">
                        <IconButton
                          aria-label={`Edit ${name}`}
                          onClick={() => onEdit(product)}
                        >
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          aria-label={`Delete ${name}`}
                          onClick={() => onDelete(product)}
                        >
                          <DeleteOutline />
                        </IconButton>
                      </Tooltip>
                    </>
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
