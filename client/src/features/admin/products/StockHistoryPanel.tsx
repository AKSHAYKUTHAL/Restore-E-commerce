import { Close } from "@mui/icons-material";
import {
  Box,
  Drawer,
  IconButton,
  Link as MuiLink,
  Skeleton,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { IAdminProduct, StockChange } from "../../../app/models/admin";
import AppPagination from "../../../app/shared/components/AppPagination";
import LoadError from "../../../app/shared/components/LoadError";
import StockLabel from "../../../app/shared/components/StockLabel";
import { describeStockChange } from "../../../lib/stockReasons";
import { useFetchStockHistoryQuery } from "../adminApi";

type Props = {
  open: boolean;
  product?: IAdminProduct;
  onClose: () => void;
};

const PAGE_SIZE = 20;

/** Every change to the stock of one product, newest first. */
export default function StockHistoryPanel({ open, product, onClose }: Props) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-labelledby": "stock-history-title",
          sx: {
            width: "min(560px, 100vw)",
            px: { xs: 2.5, sm: 4 },
            py: 2,
            bgcolor: "background.default",
          },
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography
          id="stock-history-title"
          variant="h4"
          component="h2"
        >
          Stock history
        </Typography>
        <IconButton
          aria-label="Close"
          onClick={onClose}
        >
          <Close />
        </IconButton>
      </Box>
      {product && <History product={product} />}
    </Drawer>
  );
}

function History({ product }: { product: IAdminProduct }) {
  const [pageNumber, setPageNumber] = useState(1);
  const { data, currentData, isFetching, isError, refetch } =
    useFetchStockHistoryQuery(
      { id: product.id, pageNumber, pageSize: PAGE_SIZE },
      { refetchOnMountOrArgChange: true },
    );

  const renderChanges = () => {
    if (isError && !isFetching)
      return (
        <LoadError
          message="The stock history didn't load"
          onRetry={refetch}
        />
      );

    if (!data)
      return (
        <Skeleton
          variant="rounded"
          height={320}
        />
      );

    if (data.items.length === 0)
      return (
        <Typography color="text.secondary">
          No changes yet. From now on, every order, delivery and correction
          shows up here.
        </Typography>
      );

    return (
      <Box
        aria-busy={!currentData}
        sx={{ opacity: currentData ? 1 : 0.5, transition: "opacity .2s" }}
      >
        <Box
          component="ol"
          aria-label="Stock changes"
          sx={{ listStyle: "none", m: 0, p: 0 }}
        >
          {data.items.map((item) => (
            <ChangeLine
              key={item.id}
              item={item}
            />
          ))}
        </Box>
        {data.pagination.totalPages > 1 && (
          <AppPagination
            metadata={data.pagination}
            onPageChange={setPageNumber}
          />
        )}
      </Box>
    );
  };

  return (
    <>
      <Typography sx={{ mt: 1, fontWeight: 700, overflowWrap: "anywhere" }}>
        {product.name}
      </Typography>
      <Box sx={{ mt: 0.5, mb: 3 }}>
        <StockLabel
          stock={product.quantityInStock}
          lowLevel={product.lowStockLevel}
        />
      </Box>
      {renderChanges()}
    </>
  );
}

function ChangeLine({ item }: { item: StockChange }) {
  const { change, stockAfter, orderId, date, changedBy } = item;

  return (
    <Box
      component="li"
      sx={{
        display: "flex",
        gap: 2,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Typography
        sx={{
          width: 48,
          flexShrink: 0,
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          color: change > 0 ? "success.main" : undefined,
        }}
      >
        {change > 0 ? `+${change}` : `−${-change}`}
      </Typography>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>
          {orderId !== null && (
            <>
              <MuiLink
                component={Link}
                to={`/admin/orders/${orderId}`}
                color="inherit"
              >
                Order #{orderId}
              </MuiLink>{" "}
            </>
          )}
          {describeStockChange(item)}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ overflowWrap: "anywhere" }}
        >
          {format(date, "d MMM yyyy, HH:mm")}
          {changedBy && `, by ${changedBy}`}
        </Typography>
      </Box>
      <Typography
        color="text.secondary"
        sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
      >
        {stockAfter} left
      </Typography>
    </Box>
  );
}
