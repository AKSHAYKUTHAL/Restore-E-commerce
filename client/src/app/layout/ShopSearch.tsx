import { Search } from "@mui/icons-material";
import {
  Box,
  Button,
  Dialog,
  InputBase,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useFetchProductsQuery } from "../../features/catalog/catalogApi";
import { useOpenCatalog } from "../../lib/hooks/useOpenCatalog";
import PriceLabel from "../shared/components/PriceLabel";
import ProductPhoto from "../shared/components/ProductPhoto";

const MAX_RESULTS = 6;

/** Finds products while typing, from every page of the shop. */
export default function ShopSearch({ onClose }: { onClose: () => void }) {
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));
  const navigate = useNavigate();
  const openCatalog = useOpenCatalog();
  const [text, setText] = useState("");
  // Follows the text once typing pauses
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const { currentData, isFetching, isError } = useFetchProductsQuery(
    {
      searchTerm: term,
      orderBy: "name",
      types: [],
      brands: [],
      onSale: false,
      pageNumber: 1,
      pageSize: MAX_RESULTS,
    },
    { skip: term === "" },
  );
  const typed = text.trim();
  const isWaiting = typed !== term || isFetching;
  const products = typed && term ? (currentData?.items ?? []) : [];
  const total = currentData?.pagination.totalCount ?? 0;

  const showAll = (event?: FormEvent) => {
    event?.preventDefault();
    if (!typed) return;
    openCatalog({ searchTerm: typed });
    onClose();
    navigate("/catalog");
  };

  const renderStatus = () => {
    if (!typed || (products.length > 0 && !isError)) return null;
    if (isWaiting) return "Searching…";
    return isError ? "The search didn't work. Please try again." : "Nothing found";
  };
  const status = renderStatus();

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isPhone}
      aria-label="Search the shop"
      slotProps={{
        paper: {
          sx: { borderRadius: isPhone ? 0 : 3, alignSelf: "flex-start" },
        },
      }}
    >
      <Box
        component="form"
        role="search"
        onSubmit={showAll}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 2.5,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Search sx={{ color: "text.secondary" }} />
        <InputBase
          autoFocus
          fullWidth
          placeholder="Search the gear"
          value={text}
          onChange={(e) => setText(e.target.value)}
          inputProps={{ "aria-label": "Search the gear" }}
          sx={{ py: 1.75, fontSize: "1.1rem" }}
        />
        <Button
          color="inherit"
          size="small"
          onClick={onClose}
          sx={{ px: 1 }}
        >
          Close
        </Button>
      </Box>
      {(products.length > 0 || status) && (
        <Box sx={{ p: 1.25, overflowY: "auto" }}>
          <Box
            component="ul"
            aria-label="Products"
            sx={{ listStyle: "none", m: 0, p: 0 }}
          >
            {products.map((product) => (
              <li key={product.id}>
                <Box
                  component={Link}
                  to={`/catalog/${product.id}`}
                  state={{ product }}
                  onClick={onClose}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.75,
                    p: 1,
                    borderRadius: 2,
                    color: "inherit",
                    textDecoration: "none",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <ProductPhoto
                    src={product.pictureUrl}
                    size={56}
                  />
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {product.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {product.brand}, {product.type}
                    </Typography>
                  </Box>
                  <Typography>
                    <PriceLabel
                      price={product.price}
                      originalPrice={product.originalPrice}
                    />
                  </Typography>
                </Box>
              </li>
            ))}
          </Box>
          {status && (
            <Typography
              role="status"
              color="text.secondary"
              sx={{ p: 1 }}
            >
              {status}
            </Typography>
          )}
          {products.length > 0 && total > MAX_RESULTS && (
            <Button
              fullWidth
              color="inherit"
              onClick={() => showAll()}
              sx={{ mt: 1 }}
            >
              See all {total} results
            </Button>
          )}
        </Box>
      )}
    </Dialog>
  );
}
