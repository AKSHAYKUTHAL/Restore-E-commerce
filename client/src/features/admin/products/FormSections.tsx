import { Box, ButtonBase, Grid2, Paper, Typography } from "@mui/material";
import { useRef, useState, type ReactNode } from "react";

export type FormSection = {
  id: string;
  title: string;
  description?: string;
  fields: ReactNode;
};

type Props = {
  sections: FormSection[];
  // Stays beside the fields on wide screens
  aside: ReactNode;
};

/** A long form in named parts, with links that jump to each of them. */
export default function FormSections({ sections, aside }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(sections[0].id);

  const getPart = (id: string) =>
    scroller.current?.querySelector<HTMLElement>(`#form-${id}`);

  const handleScroll = () => {
    const box = scroller.current;
    if (!box) return;
    // The last part may be too short to reach the top
    const isAtEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    const top = box.getBoundingClientRect().top + 60;
    const passed = sections.filter(
      ({ id }) => (getPart(id)?.getBoundingClientRect().top ?? 0) <= top,
    );
    const next = isAtEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0]);
    if (next) setCurrent(next.id);
  };

  return (
    <>
      <Box
        component="nav"
        aria-label="Parts of this form"
        sx={{
          display: "flex",
          flexShrink: 0,
          gap: { xs: 2, sm: 3 },
          overflowX: "auto",
          scrollbarWidth: "none",
          px: { xs: 2.5, sm: 4 },
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        {sections.map(({ id, title }) => {
          const isCurrent = id === current;
          return (
            <ButtonBase
              key={id}
              aria-current={isCurrent || undefined}
              onClick={() =>
                getPart(id)?.scrollIntoView({
                  block: "start",
                  behavior: "smooth",
                })
              }
              sx={{
                flexShrink: 0,
                py: 1.25,
                borderBottom: 3,
                borderColor: isCurrent ? "var(--jacket)" : "transparent",
                color: isCurrent ? "text.primary" : "text.secondary",
                font: "inherit",
                fontWeight: isCurrent ? 700 : 600,
                "&:hover": { color: "text.primary" },
              }}
            >
              {title}
            </ButtonBase>
          );
        })}
      </Box>
      <Box
        ref={scroller}
        onScroll={handleScroll}
        sx={{ flexGrow: 1, overflowY: "auto", px: { xs: 2, sm: 4 }, py: 2.5 }}
      >
        <Box
          sx={{
            display: "grid",
            gap: 3,
            alignItems: "start",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "minmax(0, 1.9fr) minmax(0, 1fr)",
            },
          }}
        >
          <Box sx={{ display: "grid", gap: 2 }}>
            {sections.map(({ id, title, description, fields }) => (
              <Paper
                key={id}
                id={`form-${id}`}
                component="section"
                aria-label={title}
                elevation={0}
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  scrollMarginTop: 12,
                }}
              >
                <Typography
                  variant="h6"
                  component="h3"
                >
                  {title}
                </Typography>
                {description && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {description}
                  </Typography>
                )}
                <Grid2
                  container
                  spacing={2}
                  sx={{ mt: 1.75 }}
                >
                  {fields}
                </Grid2>
              </Paper>
            ))}
          </Box>
          <Box sx={{ position: { md: "sticky" }, top: 0 }}>{aside}</Box>
        </Box>
      </Box>
    </>
  );
}
