import { format, parseISO } from "date-fns";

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
export function formatPointDate({ date, end }: { date: string; end: string }) {
  const start = parseISO(date);
  if (date === end) return format(start, "EEE d MMM");

  return `${format(start, "d MMM")} to ${format(parseISO(end), "d MMM")}`;
}

type Profit = { profit: number | null; itemsWithoutCost: number };

/** "$12.50 profit", or what is missing to know it. */
export function describeProfit({ profit, itemsWithoutCost }: Profit) {
  if (profit === null) return "profit not known";

  return itemsWithoutCost === 0
    ? `${formatMoney(profit)} profit`
    : `${formatMoney(profit)} profit, not counting ${itemsWithoutCost} without a cost price`;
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
