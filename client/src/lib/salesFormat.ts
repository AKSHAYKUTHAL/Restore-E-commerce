import { addDays, format, parseISO } from "date-fns";

const inDollars = (options: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    ...options,
  });

const exact = inDollars({});
const whole = inDollars({ maximumFractionDigits: 0 });
const compact = inDollars({ notation: "compact", maximumFractionDigits: 1 });

/** $1,234.50, for amounts that can get large or negative. */
export const formatMoney = (cents: number) => exact.format(cents / 100);

/** $1,200 on an axis, or $12K once the axis reaches $10,000. */
export const formatAxisMoney = (cents: number, largest: number) =>
  (largest >= 1_000_000 ? compact : whole).format(cents / 100);

/** "Fri 18 Dec", or "12 Dec to 18 Dec" when a point covers a week. */
export function formatPointDate(date: string, daysPerPoint: number) {
  const start = parseISO(date);
  if (daysPerPoint === 1) return format(start, "EEE d MMM");

  const end = addDays(start, daysPerPoint - 1);
  return `${format(start, "d MMM")} to ${format(end, "d MMM")}`;
}

/** Round amounts for an axis that covers the values and includes zero. */
export function getTicks(min: number, max: number) {
  const low = Math.min(min, 0);
  // At least $4, so every step is a whole dollar
  const roughStep = Math.max(max - low, 400) / 4;
  const power = 10 ** Math.floor(Math.log10(roughStep));
  const step =
    [1, 2, 5].map((x) => x * power).find((x) => x >= roughStep) ?? 10 * power;

  const first = Math.floor(low / step);
  // Keeps a full axis when there is nothing to show
  const last = Math.ceil(Math.max(max, low + roughStep * 4) / step);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
}
