import { Close, Tune } from "@mui/icons-material";
import {
  Box,
  Button,
  ButtonBase,
  MenuItem,
  Popover,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import SearchField from "../../../app/shared/components/SearchField";

type Option = { value: string; label: string };

export type ListFilter = {
  key: string;
  label: string;
  // Empty means no filter
  value: string;
  // The first option is the one for no filter
  options: Option[];
};

type Props = {
  searchLabel: string;
  search: string;
  onSearch: (search: string) => void;
  filters: ListFilter[];
  onFilter: (changes: Record<string, string>) => void;
  sort?: { value: string; options: Option[]; onChange: (value: string) => void };
};

/** Search and filters in one row. Filters in use show below it, and can be removed there. */
export default function ListToolbar({
  searchLabel,
  search,
  onSearch,
  filters,
  onFilter,
  sort,
}: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const used = filters.filter((x) => x.value !== "");
  const clearAll = () =>
    onFilter(Object.fromEntries(used.map((x) => [x.key, ""])));

  const renderSelect = (
    label: string,
    value: string,
    options: Option[],
    onChange: (value: string) => void,
  ) => (
    <TextField
      key={label}
      select
      size="small"
      label={label}
      value={options.some((x) => x.value === value) ? value : ""}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      {options.map((x) => (
        <MenuItem
          key={x.value}
          value={x.value}
        >
          {x.label}
        </MenuItem>
      ))}
    </TextField>
  );

  return (
    <Box sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
      <Box sx={{ display: "flex", gap: 1.25 }}>
        <Box sx={{ flexGrow: 1, minWidth: 0, maxWidth: { md: 460 } }}>
          <SearchField
            isSlim
            label={searchLabel}
            value={search}
            onSearch={onSearch}
          />
        </Box>
        <Button
          color="inherit"
          variant="outlined"
          startIcon={<Tune />}
          aria-haspopup="dialog"
          aria-expanded={anchor !== null}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{
            flexShrink: 0,
            px: 2,
            borderRadius: "10px",
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          Filters
        </Button>
      </Box>

      {used.length > 0 && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 1,
            mt: 1.5,
          }}
        >
          {used.map(({ key, label, value, options }) => (
            <ButtonBase
              key={key}
              aria-label={`Remove the filter ${label}`}
              onClick={() => onFilter({ [key]: "" })}
              sx={{
                gap: 0.75,
                px: 1.25,
                py: 0.5,
                borderRadius: "6px",
                bgcolor: "action.selected",
                font: "inherit",
                fontSize: ".88rem",
                fontWeight: 600,
                "& svg": { fontSize: 15, color: "text.secondary" },
              }}
            >
              <span>
                <Box
                  component="span"
                  sx={{ color: "text.secondary", fontWeight: 500 }}
                >
                  {label}:
                </Box>{" "}
                {options.find((x) => x.value === value)?.label ?? value}
              </span>
              <Close />
            </ButtonBase>
          ))}
          {used.length > 1 && (
            <Button
              color="inherit"
              size="small"
              onClick={clearAll}
              sx={{ px: 1 }}
            >
              Clear all
            </Button>
          )}
        </Box>
      )}

      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": "Filters",
            sx: { width: 300, mt: 1, p: 2.5, borderRadius: 3 },
          },
        }}
      >
        <Box sx={{ display: "grid", gap: 2 }}>
          <Typography variant="h6">Filters</Typography>
          {filters.map(({ key, label, value, options }) =>
            renderSelect(label, value, options, (next) =>
              onFilter({ [key]: next }),
            ),
          )}
          {sort &&
            renderSelect("Sort by", sort.value, sort.options, sort.onChange)}
          <Box sx={{ display: "flex", justifyContent: "space-between" }}>
            <Button
              color="inherit"
              disabled={used.length === 0}
              onClick={clearAll}
              sx={{ ml: -1.5, px: 1.5 }}
            >
              Clear filters
            </Button>
            <Button
              variant="contained"
              onClick={() => setAnchor(null)}
            >
              Done
            </Button>
          </Box>
        </Box>
      </Popover>
    </Box>
  );
}
