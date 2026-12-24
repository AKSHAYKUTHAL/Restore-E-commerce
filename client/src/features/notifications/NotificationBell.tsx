import { NotificationsNone, SettingsOutlined } from "@mui/icons-material";
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  Popover,
  Skeleton,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import NotificationItem from "./NotificationItem";
import {
  BELL_PARAMS,
  useFetchNotificationsQuery,
  useMarkAllReadMutation,
} from "./notificationsApi";

type Props = {
  // The page with all of them, in the shop or in the admin area
  allLink: string;
  // In the side menu of the admin area the list opens beside it, not below
  isBeside?: boolean;
};

export default function NotificationBell({ allLink, isBeside }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { data, isLoading } = useFetchNotificationsQuery(BELL_PARAMS);
  const [markAllRead] = useMarkAllReadMutation();
  const unread = data?.unread ?? 0;
  const close = () => setAnchor(null);

  return (
    <>
      <IconButton
        color="inherit"
        aria-label={`Notifications, ${unread} unread`}
        aria-haspopup="true"
        aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <Badge
          badgeContent={unread}
          max={9}
          color="error"
          sx={{ "& .MuiBadge-badge": { fontWeight: 800 } }}
        >
          <NotificationsNone />
        </Badge>
      </IconButton>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={
          isBeside
            ? { vertical: "bottom", horizontal: "left" }
            : { vertical: "top", horizontal: "right" }
        }
        slotProps={{
          paper: {
            sx: {
              width: 380,
              maxWidth: "calc(100vw - 24px)",
              mt: isBeside ? 0 : 1,
              ml: isBeside ? 1.5 : 0,
              borderRadius: 3,
            },
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            pl: 2,
            pr: 1,
            py: 1.25,
          }}
        >
          <Typography
            variant="h6"
            component="h2"
          >
            Notifications
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Button
              size="small"
              disabled={unread === 0}
              onClick={() => markAllRead()}
            >
              Mark all as read
            </Button>
            <Tooltip title="Notification settings">
              <IconButton
                component={Link}
                to="/account#notifications"
                onClick={close}
                aria-label="Notification settings"
                size="small"
              >
                <SettingsOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
        <Divider />

        <Box sx={{ maxHeight: "min(480px, 60vh)", overflowY: "auto" }}>
          {isLoading ? (
            [1, 2, 3].map((x) => (
              <Skeleton
                key={x}
                variant="rounded"
                height={64}
                sx={{ m: 1.5 }}
              />
            ))
          ) : data?.items.length ? (
            data.items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onOpen={close}
              />
            ))
          ) : (
            <Box sx={{ px: 3, py: 5, textAlign: "center" }}>
              <NotificationsNone
                sx={{ fontSize: 40, color: "text.disabled" }}
              />
              <Typography sx={{ mt: 1, fontWeight: 600 }}>
                You're all caught up
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
              >
                We'll let you know when something happens.
              </Typography>
            </Box>
          )}
        </Box>

        <Divider />
        <Button
          fullWidth
          component={Link}
          to={allLink}
          onClick={close}
          sx={{ py: 1.25, borderRadius: 0 }}
        >
          See all notifications
        </Button>
      </Popover>
    </>
  );
}
