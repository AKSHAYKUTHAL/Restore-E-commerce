import {
  ArrowForward,
  Inventory2Outlined,
  LocalShippingOutlined,
  Search,
} from "@mui/icons-material";
import {
  Box,
  Dialog,
  InputBase,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { useEffect, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { getOrderStatus } from "../../../lib/orderStatus";
import { currencyFormat } from "../../../lib/util";
import {
  useFetchAdminOrdersQuery,
  useFetchAdminProductsQuery,
} from "../adminApi";
import { allProducts } from "../products/allProducts";

type Result = {
  id: string;
  group: "Pages" | "Products" | "Orders";
  title: string;
  detail?: string;
  photo?: string;
  to: string;
};

const pages = [
  { title: "Overview", to: "/admin", words: "sales profit dashboard chart" },
  { title: "Product sales", to: "/admin/sales", words: "best sellers types" },
  { title: "Customers", to: "/admin/customers", words: "buyers" },
  { title: "Orders", to: "/admin/orders", words: "" },
  {
    title: "Orders to ship",
    to: "/admin/orders?status=PaymentReceived",
    words: "paid shipping",
  },
  { title: "Products", to: "/admin/products", words: "inventory stock" },
  { title: "Drafts", to: "/admin/products?view=Draft", words: "products" },
  { title: "Products on sale", to: "/admin/products?view=Sale", words: "" },
  { title: "Reorder", to: "/admin/reorder", words: "low stock buy" },
  { title: "Home page", to: "/admin/home", words: "favourites" },
  { title: "Emails", to: "/admin/emails", words: "mail sent customers" },
];

const MAX_RESULTS = 5;

/** Finds pages, products and orders from anywhere in the admin area. */
export default function QuickSearch({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));
  const [text, setText] = useState("");
  // Follows the text once typing pauses
  const [term, setTerm] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const skip = term === "";
  const paging = { searchTerm: term, pageNumber: 1, pageSize: MAX_RESULTS };
  const products = useFetchAdminProductsQuery(
    { ...allProducts, ...paging },
    { skip },
  );
  const orders = useFetchAdminOrdersQuery(
    { ...paging, status: "", problems: false, days: "" },
    { skip },
  );

  const typed = text.trim().toLowerCase();
  const isWaiting =
    typed !== term.toLowerCase() || products.isFetching || orders.isFetching;
  const hasFailed = products.isError || orders.isError;

  const results: Result[] = [
    ...pages
      .filter((x) => `${x.title} ${x.words}`.toLowerCase().includes(typed))
      .map(
        (x): Result => ({ id: x.to, group: "Pages", title: x.title, to: x.to }),
      ),
    ...(skip || typed === "" ? [] : (products.currentData?.items ?? [])).map(
      (x): Result => ({
        id: `product-${x.id}`,
        group: "Products",
        title: x.name,
        detail: `${currencyFormat(x.price)}, ${x.quantityInStock} in stock`,
        photo: x.pictureUrl,
        to: `/admin/products?search=${encodeURIComponent(x.name)}`,
      }),
    ),
    ...(skip || typed === "" ? [] : (orders.currentData?.items ?? [])).map(
      (x): Result => ({
        id: `order-${x.id}`,
        group: "Orders",
        title: `Order #${x.id}, ${x.shippingAddress.name}`,
        detail: `${currencyFormat(x.total)}, ${getOrderStatus(x.orderStatus).label}`,
        to: `/admin/orders/${x.id}`,
      }),
    ),
  ];
  const selected = Math.min(active, results.length - 1);

  const open = (result?: Result) => {
    if (!result) return;
    onClose();
    navigate(result.to);
  };

  const handleKey = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && results.length > 0) {
      event.preventDefault();
      const next = (selected + step + results.length) % results.length;
      setActive(next);
      document
        .getElementById(`found-${next}`)
        ?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter") {
      event.preventDefault();
      open(results[selected]);
    }
  };

  const renderIcon = ({ group, photo }: Result) => {
    if (photo)
      return (
        <ProductPhoto
          src={photo}
          size={36}
        />
      );
    const Icon = {
      Pages: ArrowForward,
      Products: Inventory2Outlined,
      Orders: LocalShippingOutlined,
    }[group];
    return (
      <Box sx={{ width: 36, display: "grid", placeItems: "center" }}>
        <Icon
          fontSize="small"
          sx={{ color: "text.secondary" }}
        />
      </Box>
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isPhone}
      aria-label="Search everything"
      slotProps={{
        paper: {
          sx: { borderRadius: isPhone ? 0 : 3, alignSelf: "flex-start" },
        },
      }}
    >
      <Box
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
          placeholder="Search products, orders and pages"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
          }}
          onKeyDown={handleKey}
          inputProps={{
            role: "combobox",
            "aria-label": "Search products, orders and pages",
            "aria-expanded": true,
            "aria-controls": "found",
            "aria-activedescendant":
              results.length > 0 ? `found-${selected}` : undefined,
          }}
          sx={{ py: 1.75, fontSize: "1.05rem" }}
        />
        <Box
          component="button"
          type="button"
          onClick={onClose}
          sx={{
            border: 0,
            bgcolor: "transparent",
            color: "text.secondary",
            font: "inherit",
            fontSize: ".85rem",
            cursor: "pointer",
          }}
        >
          Close
        </Box>
      </Box>

      <Box
        sx={{ maxHeight: { sm: "56vh" }, overflowY: "auto", p: 1.25 }}
        aria-busy={isWaiting}
      >
        <Box
          component="ul"
          id="found"
          role="listbox"
          aria-label="Results"
          sx={{ listStyle: "none", m: 0, p: 0 }}
        >
          {results.map((result, index) => (
            <Box
              key={result.id}
              component="li"
              role="presentation"
            >
              {result.group !== results[index - 1]?.group && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ px: 1.25, pt: index ? 1.5 : 0.5, pb: 0.5 }}
                >
                  {result.group}
                </Typography>
              )}
              <Box
                id={`found-${index}`}
                role="option"
                aria-selected={index === selected}
                onClick={() => open(result)}
                onPointerMove={() => setActive(index)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  px: 1.25,
                  py: 0.75,
                  borderRadius: 2,
                  cursor: "pointer",
                  bgcolor: index === selected ? "action.selected" : undefined,
                }}
              >
                {renderIcon(result)}
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    noWrap
                    sx={{ fontWeight: 600 }}
                  >
                    {result.title}
                  </Typography>
                  {result.detail && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {result.detail}
                    </Typography>
                  )}
                </Box>
              </Box>
            </Box>
          ))}
        </Box>
        {typed !== "" && (isWaiting || hasFailed || results.length === 0) && (
          <Typography
            role="status"
            color="text.secondary"
            sx={{ px: 1.25, py: 1.5 }}
          >
            {isWaiting
              ? "Searching…"
              : hasFailed
                ? "The search didn't work. Please try again."
                : "Nothing found"}
          </Typography>
        )}
      </Box>
    </Dialog>
  );
}
