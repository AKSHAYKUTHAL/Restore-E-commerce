import { Box, Button, Chip, Typography } from "@mui/material";
import type { ProductFilters } from "../../app/models/product";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import { resetParams, setBrands, setOnSale, setTypes } from "./catalogSlice";
import Search from "./Search";

type Props = {
  filtersData: ProductFilters;
};

const ON_SALE = "On sale";

type ChipGroupProps = {
  title: string;
  items: string[];
  selected: string[];
  onChange: (items: string[]) => void;
};

function ChipGroup({ title, items, selected, onChange }: ChipGroupProps) {
  const toggle = (item: string) =>
    onChange(
      selected.includes(item)
        ? selected.filter((x) => x !== item)
        : [...selected, item],
    );

  return (
    <Box
      role="group"
      aria-label={title}
    >
      <Typography
        variant="h6"
        component="h2"
        sx={{ mb: 1.25 }}
      >
        {title}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {items.map((item) => {
          const isSelected = selected.includes(item);
          return (
            <Chip
              key={item}
              label={item}
              aria-pressed={isSelected}
              variant={isSelected ? "filled" : "outlined"}
              onClick={() => toggle(item)}
              sx={{
                height: 38,
                px: 0.5,
                borderRadius: 999,
                fontSize: ".95rem",
                fontWeight: 600,
                ...(isSelected && {
                  bgcolor: "text.primary",
                  color: "background.default",
                  "&:hover, &:focus": { bgcolor: "text.secondary" },
                }),
              }}
            />
          );
        })}
      </Box>
    </Box>
  );
}

export default function Filters({ filtersData }: Props) {
  const { brands, types, onSale, searchTerm } = useAppSelector(
    (state) => state.catalog,
  );
  const dispatch = useAppDispatch();
  const hasFilters =
    brands.length > 0 || types.length > 0 || onSale || !!searchTerm;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Search />
      {(filtersData.hasSales || onSale) && (
        <ChipGroup
          title="Offers"
          items={[ON_SALE]}
          selected={onSale ? [ON_SALE] : []}
          onChange={(items) => dispatch(setOnSale(items.length > 0))}
        />
      )}
      <ChipGroup
        title="Type"
        items={filtersData.types}
        selected={types}
        onChange={(items) => dispatch(setTypes(items))}
      />
      <ChipGroup
        title="Brand"
        items={filtersData.brands}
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
