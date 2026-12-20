import { useRef } from "react";
import { toast } from "react-toastify";
import type { ProductChange } from "../../../app/models/admin";
import { useChangeProductsMutation } from "../adminApi";

/** Saves changes to many products together. */
export function useSaveChanges() {
  const [changeProducts, { isLoading: isSaving }] = useChangeProductsMutation();
  // A fast double click would change the stock twice
  const isBusy = useRef(false);

  /** @returns Whether everything is saved. */
  const save = async (changes: ProductChange[], successMessage: string) => {
    if (isBusy.current) return false;
    isBusy.current = true;

    try {
      await changeProducts(changes).unwrap();
      toast.success(successMessage);
      return true;
    } catch (error) {
      // Other messages are already shown. This one is about a value the API doesn't accept
      const { message } = error as { message?: string };
      if (message) toast.error(message);
      return false;
    } finally {
      isBusy.current = false;
    }
  };

  return { save, isSaving };
}
