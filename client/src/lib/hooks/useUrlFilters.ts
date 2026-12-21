import { useSearchParams } from "react-router-dom";

/**
 * Filters kept in the page address, so they survive a refresh and the Back button and can
 * be linked to. Values equal to their default are left out of the address.
 */
export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useSearchParams();

  const filters = Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => [
      key,
      params.get(key) ?? value,
    ]),
  ) as T;

  const pageNumber = Math.max(Math.floor(Number(params.get("page"))) || 1, 1);

  const update = (changes: Record<string, string>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === (defaults[key] ?? "")) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  return {
    filters,
    pageNumber,
    // Other results, so start again from the first page
    setFilters: (changes: Partial<T>) =>
      update({ ...(changes as Record<string, string>), page: "" }),
    // For what is shown of the same results, such as an opened row
    setOnPage: (changes: Partial<T>) =>
      update(changes as Record<string, string>),
    setPageNumber: (page: number) =>
      update({ page: page === 1 ? "" : String(page) }),
    reset: () => setParams({}, { replace: true, preventScrollReset: true }),
  };
}
