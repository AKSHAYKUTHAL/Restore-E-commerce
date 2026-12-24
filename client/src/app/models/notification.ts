import type { Pagination } from "./pagination";

export type AppNotification = {
  id: number;
  kind: string;
  title: string;
  text: string | null;
  // The page it opens, such as /orders/12
  link: string | null;
  // More than 1 when several of the same kind were put together
  count: number;
  createdAt: string;
  isRead: boolean;
};

export type NotificationList = {
  items: AppNotification[];
  pagination: Pagination;
  unread: number;
};

export type NotificationParams = {
  pageNumber: number;
  pageSize: number;
  isUnreadOnly: boolean;
};

export type NotificationKind = {
  name: string;
  label: string;
  description: string;
  forAdmins: boolean;
  isAlwaysOn: boolean;
};

export type NotificationSettings = {
  kinds: NotificationKind[];
  muted: string[];
};
