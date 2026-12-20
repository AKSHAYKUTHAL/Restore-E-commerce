import { addDays, differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import type { Period } from "../../../app/models/admin";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";

export const periods = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  // Exactly 52 weeks, because this long a period is shown per week
  { value: "364", label: "1 year" },
];

const MAX_DAYS = 1096;

export const toIsoDate = (date: Date) => format(date, "yyyy-MM-dd");

const getToday = () => new Date();

/** What is wrong with a chosen period, if anything. */
export function getPeriodProblem(from: string, to: string) {
  const start = parseISO(from);
  const end = parseISO(to);

  if (!isValid(start) || !isValid(end)) return "Choose both dates";
  if (start.getFullYear() < 2000) return "Choose a later first day";
  if (end < start) return "The first day must be before the last day";
  if (differenceInCalendarDays(end, getToday()) > 0)
    return "The last day can't be in the future";
  if (differenceInCalendarDays(end, start) >= MAX_DAYS)
    return "Choose at most three years";
}

const lastDays = (days: number): Period => {
  const today = getToday();
  return { from: toIsoDate(addDays(today, 1 - days)), to: toIsoDate(today) };
};

/** The period in the page address, shared by all pages with analytics. */
export function usePeriod() {
  const { filters, setFilters } = useUrlFilters({ days: "30", from: "", to: "" });
  const { from, to } = filters;

  const isCustom = !getPeriodProblem(from, to);
  const days = periods.some((x) => x.value === filters.days)
    ? filters.days
    : "30";

  return {
    period: isCustom ? { from, to } : lastDays(Number(days)),
    // Undefined for custom dates
    days: isCustom ? undefined : days,
    setDays: (value: string) => setFilters({ days: value, from: "", to: "" }),
    setDates: (dates: Period) => setFilters({ days: "30", ...dates }),
  };
}

export const countDays = ({ from, to }: Period) =>
  differenceInCalendarDays(parseISO(to), parseISO(from)) + 1;

export function formatPeriod({ from, to }: Period) {
  const start = parseISO(from);
  const end = parseISO(to);
  if (from === to) return format(end, "d MMM yyyy");

  const isSameYear = start.getFullYear() === end.getFullYear();
  return `${format(start, isSameYear ? "d MMM" : "d MMM yyyy")} to ${format(end, "d MMM yyyy")}`;
}
