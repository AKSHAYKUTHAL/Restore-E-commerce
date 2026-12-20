import { useLayoutEffect, useRef, useState } from "react";

/**
 * How many items of a row fit next to each other. Needs a hidden copy of the row with all
 * items, followed by the "More" button that shows up when they don't all fit.
 */
export function useFittingCount() {
  const rowRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const copy = copyRef.current;
    if (!row || !copy) return;

    const measure = () => {
      // Where each item ends, seen from the start of the row
      const start = copy.getBoundingClientRect().left;
      const ends = [...copy.children].map(
        (x) => x.getBoundingClientRect().right - start,
      );
      const end = ends.pop() ?? 0;
      const moreButton = end - (ends.at(-1) ?? 0);

      setCount(
        (ends.at(-1) ?? 0) <= row.clientWidth
          ? ends.length
          : ends.filter((x) => x + moreButton <= row.clientWidth).length,
      );
    };

    // The copy changes size when the items or their font change
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(copy);
    return () => observer.disconnect();
  }, []);

  return { rowRef, copyRef, count };
}
