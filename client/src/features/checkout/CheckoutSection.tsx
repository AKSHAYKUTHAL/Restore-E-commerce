import { Check } from "@mui/icons-material";
import { Box, Button, Typography } from "@mui/material";
import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  step: number;
  activeStep: number;
  title: string;
  // What was entered, shown once the section is finished
  summary?: string;
  locked?: boolean;
  onChange?: () => void;
  children: ReactNode;
};

export default function CheckoutSection({
  step,
  activeStep,
  title,
  summary,
  locked,
  onChange,
  children,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(activeStep);
  const isActive = step === activeStep;
  const isDone = step < activeStep;

  // Take keyboard and screen reader users along when a section opens
  useEffect(() => {
    if (previousStep.current !== activeStep && isActive)
      heading.current?.focus();
    previousStep.current = activeStep;
  }, [activeStep, isActive]);

  return (
    <Box
      component="section"
      sx={{
        display: "grid",
        gridTemplateColumns: "36px minmax(0, 1fr)",
        columnGap: 2,
        py: 3,
        "& + &": { borderTop: 1, borderColor: "divider" },
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          fontWeight: 800,
          transition: "background-color .3s, color .3s",
          ...(isActive
            ? { bgcolor: "var(--jacket)", color: "var(--night)" }
            : isDone
              ? { bgcolor: "success.main", color: "success.contrastText" }
              : { border: 2, borderColor: "divider", color: "text.secondary" }),
        }}
      >
        {isDone ? <Check fontSize="small" /> : step + 1}
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Typography
          ref={heading}
          tabIndex={-1}
          variant="h5"
          component="h2"
          color={isActive || isDone ? "text.primary" : "text.secondary"}
          sx={{ flexGrow: 1, outline: "none", scrollMarginTop: 100 }}
        >
          {title}
        </Typography>
        {isDone && (
          <Button
            size="small"
            color="inherit"
            disabled={locked}
            onClick={onChange}
            aria-label={`Change ${title.toLowerCase()}`}
            sx={{ my: -0.5 }}
          >
            Change
          </Button>
        )}
      </Box>

      <Box sx={{ gridColumn: { xs: "1 / -1", sm: 2 } }}>
        {isDone && summary && (
          <Typography
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            {summary}
          </Typography>
        )}
        {/* Hidden, not removed: Stripe's fields must stay on the page */}
        <Box sx={{ display: isActive ? "block" : "none", mt: 2.5 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
