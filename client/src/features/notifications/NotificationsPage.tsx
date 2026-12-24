import { NotificationsNone, SettingsOutlined } from "@mui/icons-material";
import {
  Box,
  Button,
  Divider,
  Paper,
  Skeleton,
  Typography,
} from "@mui/material";
import { Fragment } from "react";
import { Link } from "react-router-dom";
import AppPagination from "../../app/shared/components/AppPagination";
import LoadError from "../../app/shared/components/LoadError";
import { useUrlFilters } from "../../lib/hooks/useUrlFilters";
import PageHeader from "../admin/components/PageHeader";
import SwitchButtons from "../admin/components/SwitchButtons";
import NotificationItem from "./NotificationItem";
import {
  useFetchNotificationsQuery,
  useMarkAllReadMutation,
} from "./notificationsApi";

const PAGE_SIZE = 20;
const defaults = { show: "all" };

type Props = {
  // In the admin area, with its own header
  isAdmin?: boolean;
};

/** Every notification of the user, newest first. */
export default function NotificationsPage({ isAdmin }: Props) {
  const { filters, pageNumber, setFilters, setPageNumber } =
    useUrlFilters(defaults);
  const isUnreadOnly = filters.show === "unread";
  const { data, isLoading, isError, refetch } = useFetchNotificationsQuery({
    pageNumber,
    pageSize: PAGE_SIZE,
    isUnreadOnly,
  });
  const [markAllRead] = useMarkAllReadMutation();
  const unread = data?.unread ?? 0;
  const description =
    unread === 0
      ? "You've read them all."
      : `${unread} unread. They're kept for 90 days.`;

  const actions = (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      <Button
        variant="outlined"
        color="inherit"
        disabled={unread === 0}
        onClick={() => markAllRead()}
      >
        Mark all as read
      </Button>
      <Button
        component={Link}
        to="/account#notifications"
        color="inherit"
        startIcon={<SettingsOutlined />}
      >
        Settings
      </Button>
    </Box>
  );

  const renderList = () => {
    if (isLoading)
      return [1, 2, 3, 4].map((x) => (
        <Skeleton
          key={x}
          variant="rounded"
          height={72}
          sx={{ m: 2 }}
        />
      ));

    if (isError || !data)
      return (
        <Box sx={{ p: 2 }}>
          <LoadError
            message="Your notifications couldn't be loaded"
            onRetry={refetch}
          />
        </Box>
      );

    if (data.items.length === 0)
      return (
        <Box sx={{ px: 3, py: 8, textAlign: "center" }}>
          <NotificationsNone sx={{ fontSize: 48, color: "text.disabled" }} />
          <Typography sx={{ mt: 1, fontWeight: 600 }}>
            {isUnreadOnly ? "No unread notifications" : "No notifications yet"}
          </Typography>
          <Typography color="text.secondary">
            We'll let you know when something happens.
          </Typography>
        </Box>
      );

    return data.items.map((notification, i) => (
      <Fragment key={notification.id}>
        {i > 0 && <Divider />}
        <NotificationItem notification={notification} />
      </Fragment>
    ));
  };

  return (
    <Box sx={{ maxWidth: 760, mx: isAdmin ? undefined : "auto" }}>
      {isAdmin ? (
        <PageHeader
          title="Notifications"
          description={data ? description : undefined}
        >
          {actions}
        </PageHeader>
      ) : (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "end",
            justifyContent: "space-between",
            gap: 2,
            mb: { xs: 3, md: 4 },
          }}
        >
          <div>
            <Typography
              variant="h2"
              component="h1"
            >
              Notifications
            </Typography>
            {data && (
              <Typography
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                {description}
              </Typography>
            )}
          </div>
          {actions}
        </Box>
      )}

      <Box sx={{ mb: 2 }}>
        <SwitchButtons
          label="Show"
          value={isUnreadOnly ? "unread" : "all"}
          options={[
            { value: "all", label: "All" },
            { value: "unread", label: `Unread (${unread})` },
          ]}
          onChange={(show) => setFilters({ show })}
        />
      </Box>

      <Paper
        elevation={0}
        sx={{ overflow: "hidden", borderRadius: 3 }}
      >
        {renderList()}
      </Paper>

      {data && data.pagination.totalPages > 1 && (
        <AppPagination
          metadata={data.pagination}
          onPageChange={setPageNumber}
        />
      )}
    </Box>
  );
}
