import {
  Alert,
  Box,
  ButtonBase,
  Paper,
  Skeleton,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { format } from "date-fns";
import { useState } from "react";
import type { EmailSummary } from "../../../app/models/admin";
import AppPagination from "../../../app/shared/components/AppPagination";
import LoadError from "../../../app/shared/components/LoadError";
import StatusLabel from "../../../app/shared/components/StatusLabel";
import { useFetchEmailQuery, useFetchEmailsQuery } from "../adminApi";
import PageHeader from "../components/PageHeader";

const MAX_ATTEMPTS = 6;

function describe({ sentAt, attempts, lastError }: EmailSummary, canSend: boolean) {
  if (sentAt) return { label: "Sent", color: "success" } as const;
  if (!canSend) return { label: "Not sent", color: "neutral" } as const;
  if (attempts >= MAX_ATTEMPTS) return { label: "Failed", color: "error" } as const;
  return lastError
    ? ({ label: "Trying again", color: "warning" } as const)
    : ({ label: "Waiting", color: "info" } as const);
}

/** Every email of the shop, to read as the customer will. */
export default function EmailsPage() {
  const [pageNumber, setPageNumber] = useState(1);
  const [chosen, setChosen] = useState<number>();
  const { data, isLoading, isError, refetch } = useFetchEmailsQuery(
    pageNumber,
    { refetchOnMountOrArgChange: true, pollingInterval: 20_000 },
  );
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
  const shown = chosen ?? (isPhone ? undefined : data?.items[0]?.id);
  const email = data?.items.find((x) => x.id === shown);

  const renderList = () => {
    if (isLoading)
      return (
        <Skeleton
          variant="rounded"
          height={420}
        />
      );
    if (!data || isError)
      return (
        <LoadError
          message="The emails didn't load"
          onRetry={refetch}
        />
      );
    if (data.items.length === 0)
      return (
        <Typography
          color="text.secondary"
          sx={{ p: 3 }}
        >
          No emails yet. They show up here after an order, a refund or a new
          account.
        </Typography>
      );

    return (
      <>
        <Box
          component="ul"
          aria-label="Emails"
          sx={{ listStyle: "none", m: 0, p: 0 }}
        >
          {data.items.map((item) => {
            const status = describe(item, data.canSend);
            return (
              <li key={item.id}>
                <ButtonBase
                  aria-current={item.id === shown || undefined}
                  onClick={() => setChosen(item.id)}
                  sx={{
                    display: "block",
                    width: "100%",
                    px: 2.5,
                    py: 1.5,
                    textAlign: "left",
                    font: "inherit",
                    borderBottom: 1,
                    borderColor: "divider",
                    bgcolor: item.id === shown ? "action.selected" : undefined,
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                    <Typography
                      noWrap
                      sx={{ flexGrow: 1, fontWeight: 700 }}
                    >
                      {item.subject}
                    </Typography>
                    <StatusLabel
                      label={status.label}
                      color={status.color}
                    />
                  </Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    noWrap
                  >
                    To {item.to}, {format(item.createdAt, "d MMM yyyy, HH:mm")}
                  </Typography>
                  {item.lastError && !item.sentAt && (
                    <Typography
                      variant="body2"
                      color="error"
                      noWrap
                      title={item.lastError}
                    >
                      {item.lastError}
                    </Typography>
                  )}
                </ButtonBase>
              </li>
            );
          })}
        </Box>
        {data.pagination.totalPages > 1 && (
          <Box sx={{ px: 2.5 }}>
            <AppPagination
              metadata={data.pagination}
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
        description="What customers and you were sent, newest first."
      />
      {data && !data.canSend && (
        <Alert
          severity="info"
          sx={{ mb: 2.5, borderRadius: 3 }}
        >
          No email service is set up yet, so these emails are kept here and not
          sent.
        </Alert>
      )}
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
        {(!isPhone || !email) && (
          <Paper
            elevation={0}
            sx={{ borderRadius: 3, overflow: "hidden" }}
          >
            {renderList()}
          </Paper>
        )}
        {email && (
          <EmailPreview
            id={email.id}
            subject={email.subject}
            onBack={isPhone ? () => setChosen(undefined) : undefined}
          />
        )}
      </Box>
    </>
  );
}

type PreviewProps = { id: number; subject: string; onBack?: () => void };

function EmailPreview({ id, subject, onBack }: PreviewProps) {
  const { data: html, isFetching } = useFetchEmailQuery(id);

  return (
    <Paper
      elevation={0}
      sx={{ borderRadius: 3, overflow: "hidden", position: { md: "sticky" }, top: 16 }}
    >
      {onBack && (
        <ButtonBase
          onClick={onBack}
          sx={{ px: 2.5, py: 1.5, font: "inherit", fontWeight: 700 }}
        >
          ← All emails
        </ButtonBase>
      )}
      {html && !isFetching ? (
        // Without scripts, so an email can't do anything on this page
        <Box
          component="iframe"
          title={subject}
          sandbox=""
          srcDoc={html}
          sx={{ display: "block", width: "100%", height: "78vh", border: 0 }}
        />
      ) : (
        <Skeleton
          variant="rectangular"
          height={560}
        />
      )}
    </Paper>
  );
}
