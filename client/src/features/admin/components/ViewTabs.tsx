import { Box, Tab, Tabs } from "@mui/material";

type Props<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
};

/** The main ways to look at a list, each with how much is in it. */
export default function ViewTabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>) {
  return (
    <Tabs
      aria-label={label}
      value={value}
      onChange={(_, next: T) => onChange(next)}
      variant="scrollable"
      scrollButtons={false}
      sx={{
        minHeight: 0,
        borderBottom: 1,
        borderColor: "divider",
        px: { xs: 1, sm: 1.5 },
        "& .MuiTabs-indicator": {
          height: 3,
          borderRadius: "3px 3px 0 0",
          bgcolor: "var(--jacket)",
        },
      }}
    >
      {options.map((x) => (
        <Tab
          key={x.value}
          value={x.value}
          label={
            <span>
              {x.label}{" "}
              <Box
                component="span"
                sx={{
                  ml: 0.25,
                  color: "text.secondary",
                  fontWeight: 500,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {x.count}
              </Box>
            </span>
          }
          sx={{
            minWidth: 0,
            minHeight: 52,
            px: 1.5,
            color: "text.secondary",
            fontSize: ".95rem",
            fontWeight: 600,
            textTransform: "none",
            "&:hover": { color: "text.primary" },
            "&.Mui-selected": { color: "text.primary", fontWeight: 700 },
          }}
        />
      ))}
    </Tabs>
  );
}
