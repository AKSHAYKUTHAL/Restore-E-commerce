import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description: string;
  children: ReactNode;
};

/** A photo on one side and a short form on the other. */
export default function AuthLayout({ title, description, children }: Props) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { md: "1.15fr 1fr" },
        minHeight: { md: "min(680px, 74vh)" },
        overflow: "hidden",
        borderRadius: 4,
        bgcolor: "background.paper",
      }}
    >
      <Box
        component="img"
        src="/images/air.webp"
        alt=""
        sx={{
          width: "100%",
          height: { xs: 170, md: "100%" },
          objectFit: "cover",
          objectPosition: "36% 55%",
        }}
      />
      <Box
        sx={{
          alignSelf: "center",
          width: "100%",
          maxWidth: 460,
          mx: "auto",
          px: { xs: 2.5, sm: 5 },
          py: { xs: 4, md: 6 },
        }}
      >
        <Typography
          variant="h3"
          component="h1"
        >
          {title}
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ mt: 1, mb: 3.5 }}
        >
          {description}
        </Typography>
        {children}
      </Box>
    </Box>
  );
}
