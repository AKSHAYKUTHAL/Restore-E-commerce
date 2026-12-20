import { useEffect, useState } from "react";

/** Tries to load photos, for links that come from a file. */
export function useBrokenPhotos(links: string[]) {
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  // The list is a new one on every render
  const key = [...new Set(links)].join(" ");

  useEffect(() => {
    const images = key
      .split(" ")
      .filter(Boolean)
      .map((link) => {
        const image = new Image();
        const finish = (isLoaded: boolean) =>
          setLoaded((current) => ({ ...current, [link]: isLoaded }));
        image.onload = () => finish(true);
        image.onerror = () => finish(false);
        image.src = link;
        return image;
      });

    return () => {
      for (const image of images) image.onload = image.onerror = null;
    };
  }, [key]);

  return {
    isChecking: links.some((x) => loaded[x] === undefined),
    broken: links.filter((x) => loaded[x] === false),
  };
}
