import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithErrorHandling } from "../../app/api/baseApi";
import type {
  AppNotification,
  NotificationList,
  NotificationParams,
  NotificationSettings,
} from "../../app/models/notification";

// What the bell shows. The tab title uses the same, so it is asked for once
export const BELL_PARAMS: NotificationParams = {
  pageNumber: 1,
  pageSize: 10,
  isUnreadOnly: false,
};

// Shows them as read at once. The server is asked afterwards
const markInList = (
  list: NotificationList,
  isMarked: (notification: AppNotification) => boolean,
) => {
  for (const notification of list.items)
    if (!notification.isRead && isMarked(notification)) {
      notification.isRead = true;
      list.unread = Math.max(list.unread - 1, 0);
    }
};

export const notificationsApi = createApi({
  reducerPath: "notificationsApi",
  baseQuery: baseQueryWithErrorHandling,
  tagTypes: ["Notifications", "NotificationSettings"],
  endpoints: (builder) => ({
    fetchNotifications: builder.query<NotificationList, NotificationParams>({
      query: (params) => ({ url: "notifications", params }),
      providesTags: ["Notifications"],
    }),
    markRead: builder.mutation<void, number>({
      query: (id) => ({ url: `notifications/${id}/read`, method: "POST" }),
      onQueryStarted: async (id, { dispatch, getState, queryFulfilled }) => {
        // Every list it is in, and back as it was if saving fails
        const patches = notificationsApi.util
          .selectCachedArgsForQuery(getState(), "fetchNotifications")
          .map((args) =>
            dispatch(
              notificationsApi.util.updateQueryData(
                "fetchNotifications",
                args,
                (list) => markInList(list, (x) => x.id === id),
              ),
            ),
          );
        queryFulfilled.catch(() => patches.forEach((x) => x.undo()));
      },
    }),
    markAllRead: builder.mutation<void, void>({
      query: () => ({ url: "notifications/read-all", method: "POST" }),
      onQueryStarted: async (_, { dispatch, getState, queryFulfilled }) => {
        const patches = notificationsApi.util
          .selectCachedArgsForQuery(getState(), "fetchNotifications")
          .map((args) =>
            dispatch(
              notificationsApi.util.updateQueryData(
                "fetchNotifications",
                args,
                (list) => markInList(list, () => true),
              ),
            ),
          );
        try {
          await queryFulfilled;
          // Also the unread ones that weren't on a page yet
          dispatch(notificationsApi.util.invalidateTags(["Notifications"]));
        } catch {
          patches.forEach((x) => x.undo());
        }
      },
    }),
    fetchNotificationSettings: builder.query<NotificationSettings, void>({
      query: () => "notifications/settings",
      providesTags: ["NotificationSettings"],
    }),
    updateNotificationSettings: builder.mutation<
      NotificationSettings,
      { muted: string[] }
    >({
      query: (body) => ({
        url: "notifications/settings",
        method: "PUT",
        body,
      }),
      onQueryStarted: async ({ muted }, { dispatch, queryFulfilled }) => {
        // The switch moves at once
        const patch = dispatch(
          notificationsApi.util.updateQueryData(
            "fetchNotificationSettings",
            undefined,
            (settings) => {
              settings.muted = muted;
            },
          ),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            notificationsApi.util.upsertQueryData(
              "fetchNotificationSettings",
              undefined,
              data,
            ),
          );
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});

export const {
  useFetchNotificationsQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
  useFetchNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} = notificationsApi;
