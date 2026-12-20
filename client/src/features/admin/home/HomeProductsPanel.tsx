import { ArrowDownward, ArrowUpward, Close } from "@mui/icons-material";
import {
  Autocomplete,
  Box,
  Button,
  IconButton,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { toast } from "react-toastify";
import type { IAdminProduct } from "../../../app/models/admin";
import ProductPhoto from "../../../app/shared/components/ProductPhoto";
import { describeStatus, getCurrentPrice } from "../../../lib/merchandising";
import { currencyFormat } from "../../../lib/util";
import { useSaveHomeProductsMutation } from "../adminApi";

const MAX_PRODUCTS = 12;

type Props = {
  // In the order of the home page
  saved: number[];
  products: IAdminProduct[];
};

export default function HomeProductsPanel({ saved, products }: Props) {
  const [ids, setIds] = useState(saved);
  const [saveHomeProducts, { isLoading }] = useSaveHomeProductsMutation();

  const chosen = ids.flatMap((id) => products.find((x) => x.id === id) ?? []);
  const others = products.filter((x) => !ids.includes(x.id));
  const isChanged = ids.join() !== saved.join();

  const move = (index: number, step: 1 | -1) => {
    const next = [...ids];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setIds(next);
  };

  const handleSave = async () => {
    try {
      await saveHomeProducts(ids).unwrap();
      toast.success("Your home page is saved");
    } catch {
      // The API's message is already shown
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, maxWidth: 820 }}
    >
      <Autocomplete
        // Empties the field after each choice
        key={ids.length}
        options={others}
        getOptionLabel={(x) => x.name}
        getOptionKey={(x) => x.id}
        disabled={ids.length >= MAX_PRODUCTS}
        onChange={(_, product) => product && setIds([...ids, product.id])}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Add a product"
            helperText={`${ids.length} of at most ${MAX_PRODUCTS} chosen`}
          />
        )}
      />

      {chosen.length === 0 ? (
        <Typography
          color="text.secondary"
          sx={{ my: 4 }}
        >
          Nothing is chosen, so customers see your 8 most expensive products.
        </Typography>
      ) : (
        <Box
          component="ol"
          aria-label="Products on the home page"
          sx={{ listStyle: "none", m: 0, my: 2, p: 0 }}
        >
          {chosen.map((product, index) => (
            <Box
              key={product.id}
              component="li"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: { xs: 1, sm: 2 },
                py: 1.25,
                "& + li": { borderTop: 1, borderColor: "divider" },
              }}
            >
              <ProductPhoto
                src={product.pictureUrl}
                size={52}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                  {product.name}
                </Typography>
                <Typography
                  variant="body2"
                  color={
                    product.status === "Live" ? "text.secondary" : "warning"
                  }
                >
                  {product.status === "Live"
                    ? currencyFormat(getCurrentPrice(product))
                    : `${describeStatus(product.status, product.publishAt)}. Not shown until then.`}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", flexShrink: 0 }}>
                <IconButton
                  aria-label={`Move ${product.name} up`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUpward fontSize="small" />
                </IconButton>
                <IconButton
                  aria-label={`Move ${product.name} down`}
                  disabled={index === chosen.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownward fontSize="small" />
                </IconButton>
                <IconButton
                  aria-label={`Remove ${product.name}`}
                  onClick={() => setIds(ids.filter((x) => x !== product.id))}
                >
                  <Close fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
        <Button
          color="inherit"
          disabled={!isChanged || isLoading}
          onClick={() => setIds(saved)}
        >
          Undo changes
        </Button>
        <Button
          variant="contained"
          disabled={!isChanged || isLoading}
          onClick={handleSave}
        >
          {isLoading ? "Saving…" : "Save"}
        </Button>
      </Box>
    </Paper>
  );
}
