import { Box, Skeleton } from "@mui/material";
import { useFetchEmailQuery } from "../adminApi";

type Props = { id: number; subject: string };

/** One email, as the customer sees it. */
export default function EmailFrame({ id, subject }: Props) {
  // An email never changes, so it is loaded once
  const { data: html } = useFetchEmailQuery(id);

  return html ? (
    // Without scripts, so an email can't do anything on this page
    <Box
      component="iframe"
      title={subject}
      sandbox=""
      srcDoc={html}
      sx={{
        display: "block",
        width: "100%",
        height: { xs: 480, md: 560 },
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "#fff",
      }}
    />
  ) : (
    <Skeleton
      variant="rounded"
      height={480}
    />
  );
}
