import { ArrowBack, OpenInFull, Send } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Box,
  Button,
  IconButton,
  Link as MuiLink,
  Skeleton,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import type { EmailGrouping, EmailSummary } from "../../../app/models/admin";
import ConfirmDialog from "../../../app/shared/components/ConfirmDialog";
import LoadError from "../../../app/shared/components/LoadError";
import StatusLabel from "../../../app/shared/components/StatusLabel";
import { useFetchEmailsQuery, useSendEmailAgainMutation } from "../adminApi";
import { findOrders } from "../analytics/listStyles";
import EmailFrame from "./EmailFrame";
import {
  countText,
  describeEmail,
  groupTitle,
  kindLabel,
  NO_ORDER,
  timeText,
} from "./emailText";

type Props = {
  by: EmailGrouping;
  groupKey: string;
  // A short list without the emails themselves, for the order page
  isCompact?: boolean;
  // Every email open, for the big view
  isAllOpen?: boolean;
  onFullView?: () => void;
  onBack?: () => void;
};

/** The emails of one group, oldest at the top, as they were sent over time. */
export default function EmailTimeline({
  by,
  groupKey,
  isCompact,
  isAllOpen,
  onFullView,
  onBack,
}: Props) {
  const { currentData, isError, refetch } = useFetchEmailsQuery(
    { by, key: groupKey },
    { refetchOnMountOrArgChange: true, pollingInterval: 20_000 },
  );
  // Clicks on Show and Hide. Without one, only the newest email is open
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  const [copyOf, setCopyOf] = useState<EmailSummary>();
  const [sendAgain] = useSendEmailAgainMutation();
  const [sending, setSending] = useState<number>();

  if (isError && !currentData)
    return (
      <LoadError
        message="These emails didn't load"
        onRetry={refetch}
      />
    );

  if (!currentData)
    return (
      <Box sx={{ p: isCompact ? 0 : 3, display: "grid", gap: 1.5 }}>
        {[0, 1, 2].map((x) => (
          <Skeleton
            key={x}
            variant="rounded"
            height={isCompact ? 44 : 72}
          />
        ))}
      </Box>
    );

  const { items, pagination, canSend } = currentData;
  const emails = [...items].reverse();
  const newest = items[0]?.id;
  const isOpen = (id: number) => opened[id] ?? (isAllOpen || id === newest);
  const sent = items.filter((x) => x.sentAt).length;
  const failed = items.filter(
    (x) => describeEmail(x, canSend).color === "error",
  ).length;

  const send = async (email: EmailSummary) => {
    setSending(email.id);
    try {
      await sendAgain(email.id).unwrap();
      toast.success(
        email.sentAt
          ? "A copy goes out in a moment"
          : "It's tried again in a moment",
      );
    } catch {
      // The error was shown already
    } finally {
      setSending(undefined);
    }
  };

  if (emails.length === 0)
    return (
      <Typography
        color="text.secondary"
        sx={{ p: isCompact ? 0 : 3 }}
      >
        No emails here.
      </Typography>
    );

  return (
    <>
      {!isCompact && (
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            pt: 2.5,
            pb: 2,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          {onBack && (
            <Button
              color="inherit"
              startIcon={<ArrowBack />}
              onClick={onBack}
              sx={{ ml: -1.25, mb: 1 }}
            >
              All groups
            </Button>
          )}
          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography
                variant="h5"
                component="h2"
                sx={{ overflowWrap: "anywhere" }}
              >
                {groupTitle(by, groupKey)}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                {[
                  by === "Order" && groupKey !== NO_ORDER && items[0]?.customer,
                  countText(pagination.totalCount),
                  `${sent} sent`,
                  failed > 0 && `${failed} failed`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Typography>
            </Box>
            {onFullView && (
              <Tooltip title="Big view">
                <IconButton
                  aria-label="Open in a big view"
                  onClick={onFullView}
                  sx={{ mt: -0.5 }}
                >
                  <OpenInFull fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
          {by === "Order" && groupKey !== NO_ORDER && (
            <MuiLink
              component={Link}
              to={`/admin/orders/${groupKey}`}
              variant="body2"
              sx={{ display: "inline-block", mt: 1 }}
            >
              Open the order
            </MuiLink>
          )}
          {by === "Customer" && (
            <MuiLink
              component={Link}
              to={findOrders(groupKey)}
              variant="body2"
              sx={{ display: "inline-block", mt: 1 }}
            >
              See their orders
            </MuiLink>
          )}
        </Box>
      )}

      {pagination.totalCount > items.length && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ px: { xs: 2, sm: 3 }, pt: 2 }}
        >
          The newest {items.length} of {pagination.totalCount} emails.
        </Typography>
      )}

      <Box
        component="ol"
        aria-label="Emails, oldest first"
        sx={{ listStyle: "none", m: 0, p: isCompact ? 0 : { xs: 2, sm: 3 } }}
      >
        {emails.map((email, index) => {
          const status = describeEmail(email, canSend);
          const isLast = index === emails.length - 1;
          const canSendAgain = canSend && status.label !== "Waiting";
          return (
            <Box
              component="li"
              key={email.id}
              sx={{ position: "relative", pl: 3.5, pb: isLast ? 0 : 2.5 }}
            >
              {/* The line between the emails, and a dot in the colour of how it went */}
              {!isLast && (
                <Box
                  aria-hidden
                  sx={{
                    position: "absolute",
                    left: 5,
                    top: 18,
                    bottom: 0,
                    width: 2,
                    bgcolor: "divider",
                  }}
                />
              )}
              <Box
                aria-hidden
                sx={({ palette }) => ({
                  position: "absolute",
                  left: 0,
                  top: 6,
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  border: 2,
                  borderColor: "background.paper",
                  bgcolor:
                    status.color === "neutral"
                      ? palette.text.disabled
                      : palette[status.color].main,
                  boxShadow: `0 0 0 1px ${palette.divider}`,
                })}
              />

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
                <Typography
                  sx={{ flexGrow: 1, minWidth: 0, fontWeight: 700 }}
                  noWrap={isCompact}
                >
                  {email.subject}
                </Typography>
                <StatusLabel
                  label={status.label}
                  color={status.color}
                  sx={{ flexShrink: 0 }}
                />
              </Box>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ overflowWrap: "anywhere" }}
              >
                {[
                  kindLabel(email.kind),
                  `to ${email.to}`,
                  timeText(email.createdAt),
                ].join(" · ")}
              </Typography>
              {email.lastError && !email.sentAt && (
                <Typography
                  variant="body2"
                  color="error"
                  sx={{ mt: 0.25, overflowWrap: "anywhere" }}
                >
                  {email.lastError}
                </Typography>
              )}

              {(!isCompact || canSendAgain) && (
                <Box sx={{ display: "flex", gap: 1, mt: 0.75, ml: -1 }}>
                  {!isCompact && (
                    <Button
                      size="small"
                      aria-expanded={isOpen(email.id)}
                      onClick={() =>
                        setOpened((x) => ({
                          ...x,
                          [email.id]: !isOpen(email.id),
                        }))
                      }
                    >
                      {isOpen(email.id) ? "Hide email" : "Show email"}
                    </Button>
                  )}
                  {canSendAgain && (
                    <LoadingButton
                      size="small"
                      color="inherit"
                      startIcon={<Send sx={{ fontSize: "16px !important" }} />}
                      loading={sending === email.id}
                      loadingPosition="start"
                      onClick={() =>
                        email.sentAt ? setCopyOf(email) : send(email)
                      }
                    >
                      {email.sentAt ? "Send a copy" : "Send again"}
                    </LoadingButton>
                  )}
                </Box>
              )}
              {!isCompact && isOpen(email.id) && (
                <Box sx={{ mt: 1 }}>
                  <EmailFrame
                    id={email.id}
                    subject={email.subject}
                  />
                </Box>
              )}
            </Box>
          );
        })}
      </Box>

      <ConfirmDialog
        open={copyOf !== undefined}
        title="Send this email again?"
        message={
          copyOf
            ? `${copyOf.to} gets "${copyOf.subject}" once more. It was sent already, on ${timeText(copyOf.sentAt!)}.`
            : ""
        }
        confirmLabel="Send a copy"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (copyOf) send(copyOf);
          setCopyOf(undefined);
        }}
        onCancel={() => setCopyOf(undefined)}
      />
    </>
  );
}
