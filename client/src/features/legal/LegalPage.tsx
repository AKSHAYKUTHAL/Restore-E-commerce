import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { shopInfo } from "../../lib/shopInfo";

type PageProps = { title: string; intro: ReactNode; children: ReactNode };

/** The frame shared by the privacy and terms pages. */
export default function LegalPage({ title, intro, children }: PageProps) {
  return (
    <Box sx={{ display: "grid", gap: 5, maxWidth: 760 }}>
      <div>
        <Typography
          variant="h2"
          component="h1"
        >
          {title}
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ mt: 1 }}
        >
          Last updated {shopInfo.legalUpdated}
        </Typography>
      </div>
      <Typography sx={{ lineHeight: 1.65 }}>{intro}</Typography>
      {children}
    </Box>
  );
}

type SectionProps = { title: string; children: ReactNode };

export function LegalSection({ title, children }: SectionProps) {
  return (
    <Box
      component="section"
      sx={{
        "& p, & li": { lineHeight: 1.65 },
        "& ul": { m: 0, pl: 3, display: "grid", gap: 0.75 },
      }}
    >
      <Typography
        variant="h5"
        component="h2"
        sx={{ mb: 1.25 }}
      >
        {title}
      </Typography>
      <Box sx={{ display: "grid", gap: 1.5 }}>{children}</Box>
    </Box>
  );
}
