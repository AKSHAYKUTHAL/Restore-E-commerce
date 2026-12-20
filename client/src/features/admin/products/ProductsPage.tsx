import { Add, FileDownload, FileUpload } from "@mui/icons-material";
import {
  Box,
  Button,
  Paper,
  Skeleton,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import type { IAdminProduct, ProductView } from "../../../app/models/admin";
import AppPagination from "../../../app/shared/components/AppPagination";
import ConfirmDialog from "../../../app/shared/components/ConfirmDialog";
import LoadError from "../../../app/shared/components/LoadError";
import { downloadCsv } from "../../../lib/csv";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { countProducts } from "../../../lib/productChanges";
import { toSheet } from "../../../lib/productSheet";
import {
  useFetchAdminProductsQuery,
  useFetchProductFiltersQuery,
  useLazyFetchAllProductsQuery,
} from "../adminApi";
import ListToolbar from "../components/ListToolbar";
import PageHeader from "../components/PageHeader";
import ViewTabs from "../components/ViewTabs";
import BulkEditDialog from "./BulkEditDialog";
import ImportDialog from "./ImportDialog";
import ProductCards from "./ProductCards";
import type { ProductActions } from "./ProductMenu";
import ProductPanel from "./ProductPanel";
import ProductTable from "./ProductTable";
import SelectionBar from "./SelectionBar";
import StockHistoryPanel from "./StockHistoryPanel";
import { useProductRemoval } from "./useProductRemoval";
import { useSaveChanges } from "./useSaveChanges";

const PAGE_SIZE = 10;

const defaults = {
  view: "All",
  search: "",
  brand: "",
  type: "",
  sort: "name",
};

const views: ProductView[] = [
  "All",
  "Sale",
  "Draft",
  "Low",
  "Out",
  "NoCost",
  "Deleted",
];

const sortOptions = [
  { value: "name", label: "Name, A to Z" },
  { value: "nameDesc", label: "Name, Z to A" },
  { value: "price", label: "Price, low to high" },
  { value: "priceDesc", label: "Price, high to low" },
  { value: "stock", label: "Stock, low to high" },
  { value: "stockDesc", label: "Stock, high to low" },
];

const withAll = (label: string, items: string[] = []) => [
  { value: "", label },
  ...items.map((item) => ({ value: item, label: item })),
];

export default function ProductsPage() {
  const { filters, pageNumber, setFilters, setPageNumber, reset } =
    useUrlFilters(defaults);
  const view = views.find((x) => x === filters.view) ?? "All";

  const listed = {
    view,
    searchTerm: filters.search,
    brands: filters.brand,
    types: filters.type,
    orderBy: filters.sort,
  };

  const { data, currentData, isLoading, isFetching, isError, refetch } =
    useFetchAdminProductsQuery(
      { ...listed, pageNumber, pageSize: PAGE_SIZE },
      { refetchOnMountOrArgChange: true },
    );
  const { data: options } = useFetchProductFiltersQuery();
  const { remove, restore } = useProductRemoval();
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));

  // The product is kept while the panel or dialog closes, so its text doesn't jump
  const [panel, setPanel] = useState<{
    open: boolean;
    product?: IAdminProduct;
    isCopy?: boolean;
  }>({ open: false });
  const [history, setHistory] = useState<{
    open: boolean;
    product?: IAdminProduct;
  }>({ open: false });
  const [deletion, setDeletion] = useState<{
    open: boolean;
    product?: IAdminProduct;
  }>({ open: false });

  // Ticks belong to one list. Another search or view starts without any, so products that
  // are out of sight can't be changed by accident
  const list = JSON.stringify({ ...listed, orderBy: undefined });
  const [selection, setSelection] = useState({ list, ids: [] as number[] });
  const selected = selection.list === list ? selection.ids : [];
  const setSelected = (ids: number[]) => setSelection({ list, ids });

  const [openDialog, setOpenDialog] = useState<"edit" | "delete" | "import">();
  const closeDialog = () => setOpenDialog(undefined);
  const [fetchAll, { isFetching: isFetchingAll }] =
    useLazyFetchAllProductsQuery();
  const { save, isSaving } = useSaveChanges();

  // On every page, not only this one
  const fetchListed = async () => {
    try {
      return await fetchAll(listed).unwrap();
    } catch {
      toast.error("Your products didn't load. Please try again");
    }
  };

  const selectAll = async () => {
    const products = await fetchListed();
    if (products) setSelected(products.map((x) => x.id));
  };

  const exportProducts = async () => {
    const products = await fetchListed();
    if (products)
      downloadCsv(
        `products-${format(new Date(), "yyyy-MM-dd")}.csv`,
        toSheet(products),
      );
  };

  const removeSelected = async (isDeleted: boolean) => {
    const count = selected.length;
    const isSaved = await save(
      selected.map((id) => ({ id, isDeleted })),
      `${countProducts(count)} ${count === 1 ? "is" : "are"} ${isDeleted ? "deleted" : "restored"}`,
    );
    if (isSaved) setSelected([]);
  };

  const setStatus = (product: IAdminProduct, status: "Live" | "Draft") =>
    save(
      [{ id: product.id, status }],
      status === "Live"
        ? `${product.name} is now in the shop`
        : `${product.name} is hidden, as a draft`,
    );

  // Deleting the last product of the last page leaves that page empty
  const totalPages = currentData?.pagination.totalPages ?? 0;
  useEffect(() => {
    if (totalPages > 0 && pageNumber > totalPages) setPageNumber(totalPages);
  });

  const counts = data?.counts;
  const tabs: { value: ProductView; label: string; count?: number }[] = [
    { value: "All", label: "All", count: counts?.all },
    { value: "Sale", label: "On sale", count: counts?.sale },
    { value: "Draft", label: "Drafts", count: counts?.draft },
    { value: "Low", label: "Low stock", count: counts?.low },
    { value: "Out", label: "Out of stock", count: counts?.out },
  ];
  // Less important ones are with the filters
  const isTab = tabs.some((x) => x.value === view);

  const actions: ProductActions = {
    onEdit: (product) => setPanel({ open: true, product }),
    onDuplicate: (product) => setPanel({ open: true, product, isCopy: true }),
    onDelete: (product) => setDeletion({ open: true, product }),
    onHistory: (product) => setHistory({ open: true, product }),
    onRestore: restore,
    onStatus: setStatus,
  };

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
        <Box sx={{ px: 3, pb: 4 }}>
          <LoadError
            message="Your products didn't load"
            onRetry={refetch}
          />
        </Box>
      );

    if (data.items.length === 0)
      return (
        <Box sx={{ px: 3, pt: 1, pb: 4 }}>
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
        {isPhone ? (
          <ProductCards
            products={data.items}
            selected={selected}
            onSelect={setSelected}
            actions={actions}
          />
        ) : (
          <ProductTable
            products={data.items}
            orderBy={filters.sort}
            selected={selected}
            onSelect={setSelected}
            onSort={(sort) => setFilters({ sort })}
            actions={actions}
          />
        )}
        <Box sx={{ display: "flow-root", px: { xs: 2, sm: 3 } }}>
          <AppPagination
            metadata={data.pagination}
            onPageChange={setPageNumber}
          />
        </Box>
        {selected.length > 0 && (
          <SelectionBar
            count={selected.length}
            total={data.pagination.totalCount}
            isDeletedView={view === "Deleted"}
            isBusy={isSaving || isFetchingAll}
            onSelectAll={selectAll}
            onEdit={() => setOpenDialog("edit")}
            onDelete={() => setOpenDialog("delete")}
            onRestore={() => removeSelected(false)}
            onClear={() => setSelected([])}
          />
        )}
      </Box>
    );
  };

  return (
    <>
      <PageHeader title="Products">
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Button
            color="inherit"
            startIcon={<FileDownload />}
            disabled={isFetchingAll || !data?.items.length}
            onClick={exportProducts}
          >
            Export
          </Button>
          <Button
            color="inherit"
            startIcon={<FileUpload />}
            onClick={() => setOpenDialog("import")}
          >
            Import
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setPanel({ open: true })}
          >
            Add product
          </Button>
        </Box>
      </PageHeader>

      <Paper
        elevation={0}
        sx={{ borderRadius: 3, overflow: "clip" }}
      >
        <ViewTabs
          label="View"
          value={isTab ? view : "All"}
          options={tabs}
          onChange={(value) => setFilters({ view: value })}
        />
        <ListToolbar
          searchLabel="Search products"
          search={filters.search}
          onSearch={(search) => setFilters({ search })}
          filters={[
            {
              key: "brand",
              label: "Brand",
              value: filters.brand,
              options: withAll("All brands", options?.brands),
            },
            {
              key: "type",
              label: "Type",
              value: filters.type,
              options: withAll("All types", options?.types),
            },
            {
              key: "view",
              label: "Show",
              value: isTab ? "" : view,
              options: [
                { value: "", label: "All products" },
                {
                  value: "NoCost",
                  label: `No cost price (${counts?.noCost ?? 0})`,
                },
                { value: "Deleted", label: `Deleted (${counts?.deleted ?? 0})` },
              ],
            },
          ]}
          onFilter={({ view: next, ...changes }) =>
            setFilters(
              next === undefined
                ? changes
                : { ...changes, view: next || defaults.view },
            )
          }
          sort={{
            value: filters.sort,
            options: sortOptions,
            onChange: (sort) => setFilters({ sort }),
          }}
        />
        {renderProducts()}
      </Paper>

      <ProductPanel
        open={panel.open}
        product={panel.product}
        isCopy={panel.isCopy}
        onClose={() => setPanel((current) => ({ ...current, open: false }))}
      />
      <StockHistoryPanel
        open={history.open}
        product={history.product}
        onClose={() => setHistory((current) => ({ ...current, open: false }))}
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
          if (!deletion.product) return;
          setSelected(selected.filter((id) => id !== deletion.product?.id));
          remove(deletion.product);
        }}
        onCancel={() =>
          setDeletion((current) => ({ ...current, open: false }))
        }
      />
      <ConfirmDialog
        open={openDialog === "delete"}
        title={`Delete ${countProducts(selected.length)}?`}
        message="Shoppers won't see them anymore. Past orders keep them, and you can restore them later."
        confirmLabel="Delete"
        cancelLabel="Keep them"
        onConfirm={() => {
          closeDialog();
          removeSelected(true);
        }}
        onCancel={closeDialog}
      />
      {openDialog === "edit" && (
        <BulkEditDialog
          ids={selected}
          onSaved={() => {
            closeDialog();
            setSelected([]);
          }}
          onClose={closeDialog}
        />
      )}
      {openDialog === "import" && <ImportDialog onClose={closeDialog} />}
    </>
  );
}
