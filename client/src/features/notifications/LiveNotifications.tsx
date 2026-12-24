import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { Box, Typography } from "@mui/material";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import type { AppNotification } from "../../app/models/notification";
import { useAppDispatch } from "../../app/store/store";
import { playChime, useDeviceChoice } from "../../lib/notificationDevice";
import {
  BELL_PARAMS,
  notificationsApi,
  useFetchNotificationsQuery,
  useMarkReadMutation,
} from "./notificationsApi";

const HUB_URL = `${import.meta.env.VITE_API_URL}/hubs/notifications`;
const TITLE = document.title;
// At most this many popups for one message, such as several orders at once
const MAX_TOASTS = 3;

// Tries again for as long as the page is open: after a deploy the server is soon back
const retryDelays = [0, 2000, 10000, 30000];
const retryPolicy = {
  nextRetryDelayInMilliseconds: ({
    previousRetryCount,
  }: {
    previousRetryCount: number;
  }) => retryDelays[previousRetryCount] ?? 60000,
};

/**
 * For signed-in users: keeps a connection to the shop, so new notifications show at once,
 * with a popup, a soft sound and the count in the tab title. Nothing is asked of the shop
 * until something happens.
 */
export default function LiveNotifications() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [markRead] = useMarkReadMutation();
  const { data } = useFetchNotificationsQuery(BELL_PARAMS);
  const showCount = useDeviceChoice("tabCount");
  const unread = data?.unread ?? 0;

  useEffect(() => {
    document.title =
      showCount && unread > 0
        ? `(${unread > 9 ? "9+" : unread}) ${TITLE}`
        : TITLE;
  }, [showCount, unread]);

  // Back to the plain title when they sign out
  useEffect(() => () => void (document.title = TITLE), []);

  useEffect(() => {
    const refresh = () =>
      dispatch(notificationsApi.util.invalidateTags(["Notifications"]));

    const show = (notifications: AppNotification[]) => {
      refresh();
      playChime();
      for (const notification of notifications.slice(0, MAX_TOASTS))
        toast(
          <Box>
            <Typography sx={{ fontWeight: 700, lineHeight: 1.35 }}>
              {notification.title}
            </Typography>
            {notification.text && (
              <Typography
                variant="body2"
                sx={{ mt: 0.25, opacity: 0.8 }}
              >
                {notification.text}
              </Typography>
            )}
          </Box>,
          {
            toastId: `notification-${notification.id}-${notification.count}`,
            theme: "light",
            onClick: () => {
              markRead(notification.id);
              if (notification.link) navigate(notification.link);
            },
          },
        );
    };

    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL, { withCredentials: true })
      .withAutomaticReconnect(retryPolicy)
      .configureLogging(LogLevel.None)
      .build();
    connection.on("notifications", show);
    // Some may have come while it was away
    connection.onreconnected(refresh);

    let isStopped = false;
    const start = async () => {
      try {
        await connection.start();
      } catch {
        // Such as no connection right now: try again later
        if (!isStopped) setTimeout(start, 60000);
      }
    };
    start();

    return () => {
      isStopped = true;
      if (connection.state !== HubConnectionState.Disconnected)
        connection.stop();
    };
  }, [dispatch, navigate, markRead]);

  return null;
}
