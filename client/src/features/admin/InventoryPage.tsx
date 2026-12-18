import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import { useFetchProductsQuery } from "../catalog/catalogApi";
import { currencyFormat } from "../../lib/util";
import StockLabel from "../../app/shared/components/StockLabel";
import AppPagination from "../../app/shared/components/AppPagination";
import { setPageNumber } from "../catalog/catalogSlice";
import type { IProduct } from "../../app/models/product";
import { useState } from "react";
import { Delete, Edit } from "@mui/icons-material";
import ProductForm from "./ProductForm";
import { useDeleteProductMutation } from "./adminApi";

export default function InventoryPage() {
  const productParams = useAppSelector((state) => state.catalog);
  const { data, refetch } = useFetchProductsQuery(productParams);
  const dispatch = useAppDispatch();
  const [editMode, setEditMode] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<IProduct | null>(null);
  const [deleteProduct, { isLoading: isDeleting }] =
    useDeleteProductMutation();

  const handleSelectProduct = (product: IProduct) => {
    setSelectedProduct(product);
    setEditMode(true);
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await deleteProduct(id);
      refetch();
    } catch (error) {
      console.log(error);
    }
  };

  if (editMode)
    return (
      <ProductForm
        setEditMode={setEditMode}
        product={selectedProduct}
        refetch={refetch}
        setSelectedProduct={setSelectedProduct}
      />
    );

  return (
    <>
      <Box
        display="flex"
        justifyContent="space-between"
      >
        <Typography
          sx={{ p: 2 }}
          variant="h4"
        >
          Inventory
        </Typography>
        <Button
          onClick={() => setEditMode(true)}
          sx={{ m: 2 }}
          size="large"
          variant="contained"
        >
          Create
        </Button>
      </Box>
      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell align="left">Product</TableCell>
              <TableCell align="right">Price</TableCell>
              <TableCell align="center">Type</TableCell>
              <TableCell align="center">Brand</TableCell>
              <TableCell align="center">Quantity</TableCell>
              <TableCell align="right"></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data &&
              data.items.map((product, index) => (
                <TableRow
                  key={product.id}
                  sx={{
                    "&:last-child td, &:last-child th": { border: 0 },
                  }}
                >
                  <TableCell
                    component="th"
                    scope="row"
                  >
                    {`${index + 1}(${product.id})`}
                  </TableCell>
                  <TableCell align="left">
                    <Box
                      display="flex"
                      alignItems="center"
                    >
                      <img
                        src={product.pictureUrl}
                        alt={product.name}
                        style={{ height: 50, marginRight: 20 }}
                      />
                      <span>{product.name}</span>
                    </Box>
                  </TableCell>
                  <TableCell align="right">
                    {currencyFormat(product.price)}
                  </TableCell>
                  <TableCell align="center">{product.type}</TableCell>
                  <TableCell align="center">{product.brand}</TableCell>
                  <TableCell align="center">
                    <StockLabel stock={product.quantityInStock} />
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      onClick={() => handleSelectProduct(product)}
                      startIcon={<Edit />}
                    />
                    <Button
                      onClick={() => handleDeleteProduct(product.id)}
                      disabled={isDeleting}
                      startIcon={<Delete />}
                      color="error"
                    />
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        <Box sx={{ p: 3 }}>
          {data?.pagination && data.items.length > 0 && (
            <AppPagination
              metadata={data.pagination}
              onPageChange={(page: number) => dispatch(setPageNumber(page))}
            />
          )}
        </Box>
      </TableContainer>
    </>
  );
}
