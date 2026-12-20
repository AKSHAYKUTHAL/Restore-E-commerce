import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Slider,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { FilterCount, ProductFilters } from "../../app/models/product";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import {
  resetParams,
  setBrands,
  setOnSale,
  setPrices,
  setTypes,
} from "./catalogSlice";
import Search from "./Search";

type Props = {
  filtersData: ProductFilters;
};

type CheckListProps = {
  title: string;
  items: FilterCount[];
  selected: string[];
  onChange: (items: string[]) => void;
};

const ON_SALE = "On sale";

function CheckList({ title, items, selected, onChange }: CheckListProps) {
  return (
    <Box
      role="group"
      aria-label={title}
    >
      <Typography
        variant="h6"
        component="h2"
        sx={{ mb: 0.5 }}
      >
        {title}
      </Typography>
      {items.map(({ name, count }) => (
        <FormControlLabel
          key={name}
          control={
            <Checkbox
              size="small"
              checked={selected.includes(name)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...selected, name]
                    : selected.filter((x) => x !== name),
                )
              }
            />
          }
          label={
            <>
              <Box
                component="span"
                sx={{ flexGrow: 1 }}
              >
                {name}
              </Box>
              <Box
                component="span"
                sx={{ color: "text.secondary", fontSize: ".9rem" }}
              >
                {count}
              </Box>
            </>
          }
          sx={{
            display: "flex",
            mr: 0,
            "& .MuiFormControlLabel-label": {
              display: "flex",
              alignItems: "center",
              flexGrow: 1,
              gap: 1,
            },
          }}
        />
      ))}
    </Box>
  );
}

// Whole dollars are precise enough
const toDollars = (cents: number) => `$${Math.round(cents / 100)}`;

function PriceFilter({ filtersData }: Props) {
  const { minPrice, maxPrice } = useAppSelector((state) => state.catalog);
  const dispatch = useAppDispatch();
  // Only while dragging, because every step would load the products again
  const [dragged, setDragged] = useState<number[]>();

  const lowest = Math.floor(filtersData.minPrice / 100) * 100;
  const highest = Math.ceil(filtersData.maxPrice / 100) * 100;
  if (lowest >= highest) return null;

  const [from, to] = dragged ?? [minPrice ?? lowest, maxPrice ?? highest];

  return (
    <Box
      role="group"
      aria-label="Price"
    >
      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Typography
          variant="h6"
          component="h2"
        >
          Price
        </Typography>
        <Typography sx={{ fontVariantNumeric: "tabular-nums" }}>
          {toDollars(from)} to {toDollars(to)}
        </Typography>
      </Box>
      <Box sx={{ px: 1.25 }}>
        <Slider
          value={[from, to]}
          min={lowest}
          max={highest}
          step={100}
          getAriaLabel={(index) => (index === 0 ? "Lowest" : "Highest")}
          getAriaValueText={toDollars}
          onChange={(_, value) => setDragged(value as number[])}
          onChangeCommitted={(_, value) => {
            const [low, high] = value as number[];
            setDragged(undefined);
            dispatch(
              setPrices({
                minPrice: low > lowest ? low : undefined,
                maxPrice: high < highest ? high : undefined,
              }),
            );
          }}
        />
      </Box>
    </Box>
  );
}

export default function Filters({ filtersData }: Props) {
  const { brands, types, onSale, searchTerm, minPrice, maxPrice } =
    useAppSelector((state) => state.catalog);
  const dispatch = useAppDispatch();
  const hasFilters =
    brands.length > 0 ||
    types.length > 0 ||
    onSale ||
    !!searchTerm ||
    minPrice !== undefined ||
    maxPrice !== undefined;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Search />
      {(filtersData.hasSales || onSale) && (
        <CheckList
          title="Offers"
          items={[{ name: ON_SALE, count: filtersData.saleCount }]}
          selected={onSale ? [ON_SALE] : []}
          onChange={(items) => dispatch(setOnSale(items.length > 0))}
        />
      )}
      <CheckList
        title="Type"
        items={filtersData.typeCounts}
        selected={types}
        onChange={(items) => dispatch(setTypes(items))}
      />
      <PriceFilter filtersData={filtersData} />
      <CheckList
        title="Brand"
        items={filtersData.brandCounts}
        selected={brands}
        onChange={(items) => dispatch(setBrands(items))}
      />
      <Button
        color="inherit"
        variant="outlined"
        disabled={!hasFilters}
        onClick={() => dispatch(resetParams())}
        sx={{ alignSelf: "flex-start" }}
      >
        Reset filters
      </Button>
    </Box>
  );
}
