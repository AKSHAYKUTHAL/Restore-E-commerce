import { Close } from "@mui/icons-material";
import {
  Alert,
  Box,
  ButtonBase,
  Dialog,
  IconButton,
  Paper,
  Skeleton,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { format } from "date-fns";
import { useState } from "react";
import type {
  EmailGroup,
  EmailGrouping,
  EmailState,
} from "../../../app/models/admin";
import AppPagination from "../../../app/shared/components/AppPagination";
import LoadError from "../../../app/shared/components/LoadError";
import StatusLabel from "../../../app/shared/components/StatusLabel";
import { useUrlFilters } from "../../../lib/hooks/useUrlFilters";
import { useFetchEmailGroupsQuery } from "../adminApi";
import ListToolbar from "../components/ListToolbar";
import PageHeader from "../components/PageHeader";
import SwitchButtons from "../components/SwitchButtons";
import EmailTimeline from "./EmailTimeline";
import { countText, describeGroup, groupTitle, timeText } from "./emailText";

const groupings: { value: EmailGrouping; label: string }[] = [
  { value: "Order", label: "Order" },
  { value: "Customer", label: "Customer" },
  { value: "Kind", label: "Kind" },
  { value: "Day", label: "Day" },
];

const stateOptions: { value: EmailState; label: string }[] = [
  { value: "", label: "Any status" },
  { value: "Failed", label: "Failed" },
  { value: "Retrying", label: "Trying again" },
  { value: "Unsent", label: "Not sent yet" },
];

// The grouping chosen last time
const STORAGE_KEY = "adminEmailGrouping";

const isGrouping = (value: string | null): value is EmailGrouping =>
  groupings.some((x) => x.value === value);

const savedGrouping = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  return isGrouping(saved) ? saved : "Order";
};

/** Every email of the shop, in groups that belong together, to read as the customer will. */
export default function EmailsPage() {
  const [defaults] = useState(() => ({
    by: savedGrouping(),
    search: "",
    state: "",
    open: "",
  }));
  const { filters, pageNumber, setFilters, setOnPage, setPageNumber } =
    useUrlFilters(defaults);
  const by = isGrouping(filters.by) ? filters.by : "Order";
  const state = (
    stateOptions.some((x) => x.value === filters.state) ? filters.state : ""
  ) as EmailState;
  const [isBig, setIsBig] = useState(false);
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));

  const { data, currentData, isError, refetch } = useFetchEmailGroupsQuery(
    { by, searchTerm: filters.search, state, pageNumber },
    { refetchOnMountOrArgChange: true, pollingInterval: 20_000 },
  );
  // While other groups load, the old ones stay, unless they were made another way
  const list = currentData ?? (data?.by === by ? data : undefined);
  const open =
    filters.open || (isPhone ? "" : (currentData?.items[0]?.key ?? ""));
  const isFiltered = filters.search !== "" || state !== "";

  const chooseGrouping = (next: EmailGrouping) => {
    localStorage.setItem(STORAGE_KEY, next);
    setFilters({ by: next, open: "" });
  };

  const renderGroup = (group: EmailGroup, canSend: boolean) => {
    const status = describeGroup(group, canSend);
    const isOpen = group.key === open;
    const about =
      by === "Order" || by === "Kind"
        ? `${group.customer} · ${group.latestSubject}`
        : group.latestSubject;

    return (
      <li key={group.key}>
        <ButtonBase
          aria-current={isOpen || undefined}
          onClick={() => setOnPage({ open: group.key })}
          sx={{
            display: "block",
            width: "100%",
            px: { xs: 2, sm: 3 },
            py: 1.75,
            textAlign: "left",
            font: "inherit",
            borderTop: 1,
            borderColor: "divider",
            bgcolor: isOpen ? "action.selected" : undefined,
            "&:hover": { bgcolor: isOpen ? "action.selected" : "action.hover" },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5 }}>
            <Typography
              noWrap
              sx={{ flexGrow: 1, fontWeight: 700 }}
            >
              {groupTitle(by, group.key)}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ flexShrink: 0 }}
            >
              {by === "Day"
                ? format(group.latestAt, "HH:mm")
                : timeText(group.latestAt)}
            </Typography>
          </Box>
          <Typography
            variant="body2"
            color="text.secondary"
            noWrap
          >
            {about}
          </Typography>
          <Box
            sx={{ display: "flex", alignItems: "center", gap: 1.25, mt: 0.75 }}
          >
            <StatusLabel
              label={status.label}
              color={status.color}
            />
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {countText(group.count)}
            </Typography>
          </Box>
        </ButtonBase>
      </li>
    );
  };

  const renderList = () => {
    if (!list && isError)
      return (
        <LoadError
          message="The emails didn't load"
          onRetry={refetch}
        />
      );
    if (!list)
      return (
        <Box sx={{ display: "grid", gap: 1.5, px: 3, pb: 3 }}>
          {[0, 1, 2, 3, 4].map((x) => (
            <Skeleton
              key={x}
              variant="rounded"
              height={76}
            />
          ))}
        </Box>
      );
    if (list.items.length === 0)
      return (
        <Typography
          color="text.secondary"
          sx={{ px: 3, py: 4, borderTop: 1, borderColor: "divider" }}
        >
          {isFiltered
            ? "No emails match. Try other words, or remove a filter."
            : "No emails yet. They show up here after an order, a refund or a new account."}
        </Typography>
      );

    return (
      <>
        <Box
          component="ul"
          aria-label="Groups of emails"
          sx={{ listStyle: "none", m: 0, p: 0 }}
        >
          {list.items.map((x) => renderGroup(x, list.canSend))}
        </Box>
        {list.pagination.totalPages > 1 && (
          <Box sx={{ px: 3, pb: 1 }}>
            <AppPagination
              metadata={list.pagination}
              onPageChange={setPageNumber}
            />
          </Box>
        )}
      </>
    );
  };

  return (
    <>
      <PageHeader
        title="Emails"
        description="What customers and you were sent, grouped by what belongs together."
      />
      {list && !list.canSend && (
        <Alert
          severity="info"
          sx={{ mb: 2.5, borderRadius: 3 }}
        >
          No email service is set up yet, so these emails are kept here and not
          sent.
        </Alert>
      )}

      <Box sx={{ mb: 2.5, overflowX: "auto" }}>
        <SwitchButtons
          label="Group the emails by"
          value={by}
          options={groupings}
          onChange={chooseGrouping}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 2.5,
          alignItems: "start",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "minmax(0, 1fr) minmax(0, 1.4fr)",
          },
        }}
      >
        {(!isPhone || !open) && (
          <Paper
            elevation={0}
            sx={{ borderRadius: 3, overflow: "hidden" }}
          >
            <ListToolbar
              searchLabel="Search by email, order number or subject"
              search={filters.search}
              onSearch={(search) => setFilters({ search, open: "" })}
              filters={[
                {
                  key: "state",
                  label: "Status",
                  value: state,
                  options: stateOptions,
                },
              ]}
              onFilter={(changes) => setFilters({ ...changes, open: "" })}
            />
            {renderList()}
          </Paper>
        )}
        {open && (
          <Paper
            elevation={0}
            sx={{
              borderRadius: 3,
              overflow: "hidden",
              position: { md: "sticky" },
              top: 16,
            }}
          >
            <EmailTimeline
              // Another group starts with only its newest email open
              key={`${by}:${open}`}
              by={by}
              groupKey={open}
              onFullView={isPhone ? undefined : () => setIsBig(true)}
              onBack={isPhone ? () => setOnPage({ open: "" }) : undefined}
            />
          </Paper>
        )}
      </Box>

      <Dialog
        fullScreen
        open={isBig && open !== ""}
        onClose={() => setIsBig(false)}
        aria-label={open ? groupTitle(by, open) : "Emails"}
      >
        <Box sx={{ maxWidth: 900, width: "100%", mx: "auto" }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
              px: 1.5,
              pt: 1.5,
            }}
          >
            <IconButton
              aria-label="Close the big view"
              onClick={() => setIsBig(false)}
            >
              <Close />
            </IconButton>
          </Box>
          {open && (
            <EmailTimeline
              key={`big:${by}:${open}`}
              by={by}
              groupKey={open}
              isAllOpen
            />
          )}
        </Box>
      </Dialog>
    </>
  );
}
