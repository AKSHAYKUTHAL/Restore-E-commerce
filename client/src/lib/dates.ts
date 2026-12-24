import { format, formatDistanceToNowStrict } from "date-fns";

const pattern =
  /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})(?:,? +(\d{1,2}):(\d{2})(?::\d{2})? *([ap]m)?)?$/i;

// 5/12 is 5 December or 12 May, depending on the country
const dayComesFirst = (() => {
  const parts = new Intl.DateTimeFormat().formatToParts();
  return (
    parts.findIndex((x) => x.type === "day") <
    parts.findIndex((x) => x.type === "month")
  );
})();

/** 24 Dec 2026, 09:00 */
export const showMoment = (moment: string) =>
  format(moment, "d MMM yyyy, HH:mm");

export const showDay = (moment: string) => format(moment, "d MMM yyyy");

/** What date fields and spreadsheets hold, in the time zone of this computer. */
export const toDateField = (moment?: string | null) =>
  moment ? format(moment, "yyyy-MM-dd'T'HH:mm") : "";
export const toDateCell = (moment?: string | null) =>
  moment ? format(moment, "yyyy-MM-dd HH:mm") : "";

function toMoment(
  [year, month, day]: number[],
  [hour, minute]: number[],
): string | undefined {
  const date = new Date(year, month - 1, day, hour, minute);
  const isReal =
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour;
  return isReal ? date.toISOString() : undefined;
}

/**
 * Reads a date from a date field or a spreadsheet. Excel rewrites 2026-12-24 09:00 in the
 * style of the country, so when a day can be read in two ways, the saved date wins.
 * @param endOfDay Whether a date without a time means the end of that day.
 * @returns Null for no date, or undefined when it can't be read.
 */
export function readMoment(
  text: string,
  saved?: string | null,
  endOfDay = false,
): string | null | undefined {
  const typed = text.trim().replace("T", " ");
  if (typed === "") return null;

  const match = pattern.exec(typed);
  if (!match) return undefined;

  const [, first, second, third, hourText, minuteText, half] = match;
  const [a, b, c] = [first, second, third].map(Number);

  let hour = Number(hourText ?? (endOfDay ? 23 : 0));
  const minute = Number(minuteText ?? (endOfDay ? 59 : 0));
  if (half) hour = (hour % 12) + (half.toLowerCase() === "pm" ? 12 : 0);

  const year = third.length <= 2 ? 2000 + c : c;
  const dayFirst = [year, b, a];
  const monthFirst = [year, a, b];
  const readings =
    first.length === 4
      ? [[a, b, c]]
      : dayComesFirst
        ? [dayFirst, monthFirst]
        : [monthFirst, dayFirst];

  const moments = readings.flatMap((x) => toMoment(x, [hour, minute]) ?? []);

  return saved && moments.some((x) => isSameMinute(x, saved))
    ? saved
    : moments[0];
}

const isSameMinute = (one: string, other: string) =>
  Math.floor(Date.parse(one) / 60_000) ===
  Math.floor(Date.parse(other) / 60_000);

/** Whether two moments are the same. Both can be missing. */
export const isSameMoment = (one: string | null, other: string | null) =>
  one === null || other === null ? one === other : isSameMinute(one, other);

export const isPast = (moment: string) => Date.parse(moment) <= Date.now();

// "Just now", or such as "5 minutes ago"
export function timeAgo(date: string) {
  const seconds = (Date.now() - new Date(date).getTime()) / 1000;
  return seconds < 60
    ? "Just now"
    : formatDistanceToNowStrict(new Date(date), { addSuffix: true });
}
