import { Paper, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description?: string;
  children: ReactNode;
};

export default function AccountSection({ title, description, children }: Props) {
  return (
    <Paper
      component="section"
      aria-label={title}
      elevation={0}
      sx={{ p: { xs: 2.5, sm: 3.5 }, borderRadius: 3 }}
    >
      <Typography
        variant="h5"
        component="h2"
      >
        {title}
      </Typography>
      {description && (
        <Typography
          color="text.secondary"
          sx={{ mt: 0.5 }}
        >
          {description}
        </Typography>
      )}
      {children}
    </Paper>
  );
}
