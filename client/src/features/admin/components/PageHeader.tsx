import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description?: string;
  // Buttons or other controls for the whole page
  children?: ReactNode;
};

export default function PageHeader({ title, description, children }: Props) {
  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        mb: 3,
      }}
    >
      <div>
        <Typography
          variant="h3"
          component="h1"
        >
          {title}
        </Typography>
        {description && (
          <Typography
            color="text.secondary"
            sx={{ mt: 0.75 }}
          >
            {description}
          </Typography>
        )}
      </div>
      {children}
    </Box>
  );
}
