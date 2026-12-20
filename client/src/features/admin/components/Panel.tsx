import { Box, Paper, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description?: string;
  // Next to the title
  action?: ReactNode;
  children: ReactNode;
};

/** One subject on an admin page. */
export default function Panel({ title, description, action, children }: Props) {
  return (
    <Paper
      elevation={0}
      component="section"
      aria-label={title}
      sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 3, minWidth: 0 }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 2,
          mb: 2,
        }}
      >
        <div>
          <Typography
            variant="h5"
            component="h2"
          >
            {title}
          </Typography>
          {description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.75 }}
            >
              {description}
            </Typography>
          )}
        </div>
        {action}
      </Box>
      {children}
    </Paper>
  );
}
