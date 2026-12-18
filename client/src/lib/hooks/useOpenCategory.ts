import { useAppDispatch } from "../../app/store/store";
import { resetParams, setTypes } from "../../features/catalog/catalogSlice";

/** Sets the catalog filters to one product type, or clears them when none is given. */
export const useOpenCategory = () => {
  const dispatch = useAppDispatch();

  return (type?: string) => {
    dispatch(resetParams());
    if (type) dispatch(setTypes([type]));
  };
};
