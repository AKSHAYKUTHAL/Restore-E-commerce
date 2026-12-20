import { Search as SearchIcon } from "@mui/icons-material";
import { InputAdornment, TextField } from "@mui/material";
import { useEffect, useState } from "react";

type Props = {
  label: string;
  value: string;
  onSearch: (term: string) => void;
  // For toolbars
  isSlim?: boolean;
};

/** A search box that searches shortly after typing stops. */
export default function SearchField({
  label,
  value,
  onSearch,
  isSlim = false,
}: Props) {
  const [term, setTerm] = useState(value);
  const [appliedTerm, setAppliedTerm] = useState(value);

  // The search changed elsewhere, such as "Reset filters": show the new value
  if (value !== appliedTerm) {
    setAppliedTerm(value);
    setTerm(value);
  }

  useEffect(() => {
    if (term === value) return;
    const timer = setTimeout(() => onSearch(term), 400);
    return () => clearTimeout(timer);
  }, [term, value, onSearch]);

  return (
    <TextField
      placeholder={label}
      fullWidth
      size={isSlim ? "small" : "medium"}
      type="search"
      value={term}
      onChange={(e) => setTerm(e.target.value)}
      slotProps={{
        htmlInput: { "aria-label": label },
        input: {
          sx: { borderRadius: isSlim ? "10px" : 999, bgcolor: "background.paper" },
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize={isSlim ? "small" : "medium"} />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
