import { debounce, TextField } from "@mui/material";
import { useAppSelector } from "../../app/store/store";
import { useDispatch } from "react-redux";
import { setSearchTerm } from "./catalogSlice";
import { useEffect, useMemo, useState } from "react";

export default function Search() {
  const { searchTerm } = useAppSelector((state) => state.catalog);
  const dispatch = useDispatch();

  const [term, setTerm] = useState(searchTerm);

  const debouncedSearch = useMemo(
    () =>
      debounce((value: string) => {
        dispatch(setSearchTerm(value));
      }, 500),
    [dispatch],
  );

  useEffect(() => {
    return () => {
      debouncedSearch.clear();
    };
  }, [debouncedSearch]);

  return (
    <TextField
      label="Search Products"
      variant="outlined"
      fullWidth
      type="search"
      value={term}
      onChange={(e) => {
        const value = e.target.value;
        setTerm(value);
        debouncedSearch(value);
      }}
    />
  );
}
