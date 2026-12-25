import { format, isToday, isYesterday, parseISO } from "date-fns";
import type {
  EmailGroup,
  EmailGrouping,
  EmailSummary,
} from "../../../app/models/admin";

const MAX_ATTEMPTS = 6;

// The key of the group of emails that aren't about an order
export const NO_ORDER = "none";

export const kindLabels: Record<string, string> = {
  OrderConfirmed: "Order confirmed",
  OrderShipped: "Order shipped",
  OrderDelivered: "Order delivered",
  OrderRefunded: "Order refunded",
  NewOrder: "New order, to you",
  Welcome: "Welcome",
  ResetPassword: "Reset password",
  PasswordChanged: "Password changed",
  BackInStock: "Back in stock",
  ReturnRequested: "Return request, to you",
  ReturnApproved: "Return approved",
  ReturnRejected: "Return refused",
  ReturnRefunded: "Return refunded",
};

export const kindLabel = (kind: string) => kindLabels[kind] ?? kind;

type Status = {
  label: string;
  color: "success" | "info" | "warning" | "error" | "neutral";
};

export function describeEmail(
  { sentAt, attempts }: EmailSummary,
  canSend: boolean,
): Status {
  if (sentAt) return { label: "Sent", color: "success" };
  if (attempts >= MAX_ATTEMPTS) return { label: "Failed", color: "error" };
  if (!canSend) return { label: "Not sent", color: "neutral" };
  return attempts > 0
    ? { label: "Trying again", color: "warning" }
    : { label: "Waiting", color: "info" };
}

/** How the emails of a group are doing, the worst first. */
export function describeGroup(group: EmailGroup, canSend: boolean): Status {
  if (group.failed > 0)
    return { label: `${group.failed} failed`, color: "error" };
  if (group.retrying > 0)
    return { label: `${group.retrying} trying again`, color: "warning" };
  if (group.sent === group.count)
    return {
      label: group.count === 1 ? "Sent" : "All sent",
      color: "success",
    };
  return canSend
    ? { label: "Waiting", color: "info" }
    : { label: "Not sent", color: "neutral" };
}

export function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "EEEE d MMMM yyyy");
}

export function groupTitle(by: EmailGrouping, key: string) {
  switch (by) {
    case "Order":
      return key === NO_ORDER ? "Not about an order" : `Order #${key}`;
    case "Kind":
      return kindLabel(key);
    case "Day":
      return dayLabel(parseISO(key));
    default:
      return key;
  }
}

/** The Emails page with one group open. */
export const findEmails = (by: EmailGrouping, key: string) =>
  `/admin/emails?by=${by}&open=${encodeURIComponent(key)}`;

export const countText = (count: number) =>
  `${count} email${count === 1 ? "" : "s"}`;

export const timeText = (date: string) => format(date, "d MMM, HH:mm");
