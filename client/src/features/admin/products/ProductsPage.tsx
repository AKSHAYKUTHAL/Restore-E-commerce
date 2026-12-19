import { Add } from "@mui/icons-material";
import { Box, Button, Paper, Skeleton, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import type { IAdminProduct, ProductView } from "../../../app/models/admin";
import AppPagination from "../../../app/shared/components/AppPagination";
import ChoiceChips from "../../../app/shared/components/ChoiceChips";
import ConfirmDialog from "../../../app/shared/components/ConfirmDialog";
import FilterSelect from "../../../app/shared/components/FilterSelect";
import LoadError from "../../../app/shared/components/LoadError";
import SearchField from "../../../app/shared/components/SearchField";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { useFetchFiltersQuery } from "../../catalog/catalogApi";
import { useFetchAdminProductsQuery } from "../adminApi";
import ProductPanel from "./ProductPanel";
import ProductTable from "./ProductTable";
import { useProductRemoval } from "./useProductRemoval";

const PAGE_SIZE = 10;

const defaults = {
  view: "All",
  search: "",
  brand: "",
  type: "",
  sort: "name",
};

const views: ProductView[] = ["All", "Low", "Out", "NoCost", "Deleted"];

const withAll = (label: string, items: string[] = []) => [
  { value: "", label },
  ...items.map((item) => ({ value: item, label: item })),
];

export default function ProductsPage() {
  const { filters, pageNumber, setFilters, setPageNumber, reset } =
    useUrlFilters(defaults);
  const view = views.find((x) => x === filters.view) ?? "All";

  const { data, currentData, isLoading, isFetching, isError, refetch } =
    useFetchAdminProductsQuery(
      {
        view,
        searchTerm: filters.search,
        brands: filters.brand,
        types: filters.type,
        orderBy: filters.sort,
        pageNumber,
        pageSize: PAGE_SIZE,
      },
      { refetchOnMountOrArgChange: true },
    );
  const { data: options } = useFetchFiltersQuery();
  const { remove, restore } = useProductRemoval();

  // The product is kept while the panel or dialog closes, so its text doesn't jump
  const [panel, setPanel] = useState<{
    open: boolean;
    product?: IAdminProduct;
  }>({ open: false });
  const [deletion, setDeletion] = useState<{
    open: boolean;
    product?: IAdminProduct;
  }>({ open: false });

  // Deleting the last product of the last page leaves that page empty
  const totalPages = currentData?.pagination.totalPages ?? 0;
  useEffect(() => {
    if (totalPages > 0 && pageNumber > totalPages) setPageNumber(totalPages);
  });

  const counts = data?.counts;
  const viewOptions: { value: ProductView; label: string }[] = [
    { value: "All", label: `All ${counts?.all ?? ""}` },
    { value: "Low", label: `Low stock ${counts?.low ?? ""}` },
    { value: "Out", label: `Out of stock ${counts?.out ?? ""}` },
    { value: "NoCost", label: `No cost price ${counts?.noCost ?? ""}` },
    { value: "Deleted", label: `Deleted ${counts?.deleted ?? ""}` },
  ];

  const renderProducts = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={620}
          sx={{ borderRadius: 3 }}
        />
      );

    if (!data || (isError && !isFetching))
      return (
        <LoadError
          message="Your products didn't load"
          onRetry={refetch}
        />
      );

    if (data.items.length === 0)
      return (
        <Box sx={{ py: 4 }}>
          <Typography variant="h5">No products here</Typography>
          <Button
            variant="outlined"
            color="inherit"
            onClick={reset}
            sx={{ mt: 2 }}
          >
            Show all products
          </Button>
        </Box>
      );

    return (
      <Box
        aria-busy={!currentData}
        sx={{ opacity: currentData ? 1 : 0.5, transition: "opacity .2s" }}
      >
        <Paper
          elevation={0}
          sx={{ borderRadius: 3, overflow: "hidden" }}
        >
          <ProductTable
            products={data.items}
            orderBy={filters.sort}
            onSort={(sort) => setFilters({ sort })}
            onEdit={(product) => setPanel({ open: true, product })}
            onDelete={(product) => setDeletion({ open: true, product })}
            onRestore={restore}
          />
        </Paper>
        <AppPagination
          metadata={data.pagination}
          onPageChange={setPageNumber}
        />
      </Box>
    );
  };

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <Typography
          variant="h2"
          component="h1"
        >
          Products
        </Typography>
        <Button
          variant="contained"
          size="large"
          startIcon={<Add />}
          onClick={() => setPanel({ open: true })}
        >
          Add product
        </Button>
      </Box>

      <Box sx={{ display: "grid", gap: 2.5, mb: 3 }}>
        <ChoiceChips
          label="View"
          value={view}
          options={viewOptions}
          onChange={(value) => setFilters({ view: value })}
        />
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
          <Box sx={{ flex: "1 1 260px" }}>
            <SearchField
              label="Search products"
              value={filters.search}
              onSearch={(search) => setFilters({ search })}
            />
          </Box>
          <FilterSelect
            label="Brand"
            value={filters.brand}
            options={withAll("All brands", options?.brands)}
            onChange={(brand) => setFilters({ brand })}
          />
          <FilterSelect
            label="Type"
            value={filters.type}
            options={withAll("All types", options?.types)}
            onChange={(type) => setFilters({ type })}
          />
        </Box>
      </Box>

      {renderProducts()}

      <ProductPanel
        open={panel.open}
        product={panel.product}
        onClose={() => setPanel((current) => ({ ...current, open: false }))}
      />
      <ConfirmDialog
        open={deletion.open}
        title={`Delete ${deletion.product?.name}?`}
        message="Shoppers won't see it anymore. Past orders keep it, and you can restore it later."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onConfirm={() => {
          // A second click while the dialog closes
          if (!deletion.open) return;
          setDeletion((current) => ({ ...current, open: false }));
          if (deletion.product) remove(deletion.product);
        }}
        onCancel={() =>
          setDeletion((current) => ({ ...current, open: false }))
        }
      />
    </>
  );
}
