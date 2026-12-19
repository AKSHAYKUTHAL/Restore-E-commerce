import SearchField from "../../app/shared/components/SearchField";
import { useAppDispatch, useAppSelector } from "../../app/store/store";
import { setSearchTerm } from "./catalogSlice";

export default function Search() {
  const searchTerm = useAppSelector((state) => state.catalog.searchTerm) ?? "";
  const dispatch = useAppDispatch();

  return (
    <SearchField
      label="Search the gear"
      value={searchTerm}
      onSearch={(term) => dispatch(setSearchTerm(term))}
    />
  );
}
