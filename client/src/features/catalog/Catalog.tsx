import { Close, Tune } from "@mui/icons-material";
import {
  Box,
  Button,
  Drawer,
  IconButton,
  MenuItem,
  Select,
  Typography,
} from "@mui/material";
import { useState } from "react";
import AppPagination from "../../app/shared/components/AppPagination";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import { countProducts } from "../../lib/productChanges";
import { useFetchFiltersQuery, useFetchProductsQuery } from "./catalogApi";
import {
  FIRST_SIZE,
  resetParams,
  setOrderBy,
  setPageNumber,
  showMore,
} from "./catalogSlice";
import Filters from "./Filters";
import ProductList from "./ProductList";

const sortOptions = [
  { value: "name", label: "Alphabetical" },
  { value: "priceDesc", label: "Price: high to low" },
  { value: "price", label: "Price: low to high" },
  { value: "newest", label: "Newest first" },
  { value: "rating", label: "Top rated" },
];

export default function Catalog() {
  const { isExpanded, ...productParams } = useAppSelector(
    (state) => state.catalog,
  );
  const { data, isFetching, isError, refetch } =
    useFetchProductsQuery(productParams);
  const { data: filtersData } = useFetchFiltersQuery();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const dispatch = useAppDispatch();

  const { types, orderBy, onSale } = productParams;
  const allGear = onSale ? "On sale" : "All gear";
  const title = types.length === 1 ? types[0] : allGear;
  const filters = filtersData && <Filters filtersData={filtersData} />;

  const renderProducts = () => {
    if (isError && !data)
      return (
        <>
          <Typography variant="h5">The gear didn't load</Typography>
          <Button
            variant="contained"
            onClick={refetch}
            sx={{ mt: 2 }}
          >
            Try again
          </Button>
        </>
      );

    if (data?.items.length === 0)
      return (
        <>
          <Typography variant="h5">Nothing matches those filters</Typography>
          <Button
            variant="contained"
            onClick={() => dispatch(resetParams())}
            sx={{ mt: 2 }}
          >
            Show all gear
          </Button>
        </>
      );

    const items = isExpanded ? data?.items : data?.items.slice(0, FIRST_SIZE);
    const hasMore = !!data && data.items.length > (items?.length ?? 0);

    return (
      <Box
        sx={{
          opacity: data && isFetching ? 0.5 : 1,
          transition: "opacity .2s",
        }}
      >
        <ProductList products={items} />
        {hasMore && (
          <Box sx={{ mt: 6, textAlign: "center" }}>
            <Typography
              color="text.secondary"
              sx={{ mb: 1.5 }}
            >
              {items?.length} of {data.pagination.totalCount}
            </Typography>
            <Button
              color="inherit"
              variant="outlined"
              size="large"
              onClick={() => dispatch(showMore())}
            >
              Show more
            </Button>
          </Box>
        )}
        {data && !hasMore && data.pagination.totalPages > 1 && (
          <AppPagination
            metadata={data.pagination}
            onPageChange={(page) => {
              dispatch(setPageNumber(page));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </Box>
    );
  };

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "end",
          gap: 2,
          mb: { xs: 3, md: 5 },
        }}
      >
        <Box sx={{ flexGrow: 1, width: { xs: "100%", md: "auto" } }}>
          <Typography
            variant="h2"
            component="h1"
          >
            {title}
          </Typography>
          <Typography
            role="status"
            color="text.secondary"
            sx={{ mt: 0.75, minHeight: "1.5em" }}
          >
            {data && countProducts(data.pagination.totalCount)}
          </Typography>
        </Box>
        <Button
          color="inherit"
          variant="outlined"
          startIcon={<Tune />}
          onClick={() => setFiltersOpen(true)}
          sx={{ display: { md: "none" }, height: 44 }}
        >
          Filters
        </Button>
        <Select
          value={orderBy}
          onChange={(e) => dispatch(setOrderBy(e.target.value))}
          inputProps={{ "aria-label": "Sort by" }}
          sx={{ height: 44, borderRadius: 999, minWidth: 190 }}
        >
          {sortOptions.map(({ value, label }) => (
            <MenuItem
              key={value}
              value={value}
            >
              {label}
            </MenuItem>
          ))}
        </Select>
      </Box>

      <Box sx={{ display: "flex", gap: 6 }}>
        <Box
          component="aside"
          aria-label="Filters"
          sx={{
            display: { xs: "none", md: "block" },
            width: 250,
            flexShrink: 0,
            position: "sticky",
            top: 100,
            alignSelf: "flex-start",
          }}
        >
          {filters}
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>{renderProducts()}</Box>
      </Box>

      <Drawer
        anchor="bottom"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        slotProps={{ paper: { sx: { p: 3, borderRadius: "24px 24px 0 0" } } }}
      >
        <IconButton
          aria-label="Close filters"
          onClick={() => setFiltersOpen(false)}
          sx={{ alignSelf: "flex-end", mb: 1 }}
        >
          <Close />
        </IconButton>
        {filters}
        <Button
          variant="contained"
          size="large"
          onClick={() => setFiltersOpen(false)}
          sx={{ mt: 3 }}
        >
          {data
            ? `Show ${data.pagination.totalCount} products`
            : "Show products"}
        </Button>
      </Drawer>
    </>
  );
}
