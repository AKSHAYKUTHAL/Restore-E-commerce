import { Search as SearchIcon } from "@mui/icons-material";
import { debounce, InputAdornment, TextField } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import { setSearchTerm } from "./catalogSlice";

export default function Search() {
  const searchTerm = useAppSelector((state) => state.catalog.searchTerm) ?? "";
  const dispatch = useAppDispatch();

  const [term, setTerm] = useState(searchTerm);
  const [appliedTerm, setAppliedTerm] = useState(searchTerm);

  // The search changed elsewhere, such as "Reset filters": show the new value
  if (searchTerm !== appliedTerm) {
    setAppliedTerm(searchTerm);
    setTerm(searchTerm);
  }

  const debouncedSearch = useMemo(
    () =>
      debounce((value: string) => {
        dispatch(setSearchTerm(value));
      }, 400),
    [dispatch],
  );

  useEffect(() => () => debouncedSearch.clear(), [debouncedSearch]);

  return (
    <TextField
      placeholder="Search the gear"
      fullWidth
      type="search"
      value={term}
      onChange={(e) => {
        setTerm(e.target.value);
        debouncedSearch(e.target.value);
      }}
      slotProps={{
        htmlInput: { "aria-label": "Search the gear" },
        input: {
          sx: { borderRadius: 999, bgcolor: "background.paper" },
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
