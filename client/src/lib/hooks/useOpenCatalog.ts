import { useAppDispatch } from "../../app/store/store";
import {
  resetParams,
  setOnSale,
  setOrderBy,
  setSearchTerm,
} from "../../features/catalog/catalogSlice";

type Filters = { onSale?: boolean; newest?: boolean; searchTerm?: string };

/** Sets the catalog to these filters only, for links to it. */
export const useOpenCatalog = () => {
  const dispatch = useAppDispatch();

  return ({ onSale, newest, searchTerm }: Filters) => {
    dispatch(resetParams());
    if (onSale) dispatch(setOnSale(true));
    if (newest) dispatch(setOrderBy("newest"));
    if (searchTerm) dispatch(setSearchTerm(searchTerm));
  };
};
