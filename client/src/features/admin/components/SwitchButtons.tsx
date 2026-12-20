import { ToggleButton, ToggleButtonGroup } from "@mui/material";

type Props<T extends string> = {
  label: string;
  // Nothing is chosen when this isn't one of the options
  value?: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

/** A few short choices, joined together because exactly one counts. */
export default function SwitchButtons<T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>) {
  return (
    <ToggleButtonGroup
      exclusive
      aria-label={label}
      value={value ?? null}
      // Null when the chosen one is clicked again
      onChange={(_, next: T | null) => next !== null && onChange(next)}
      sx={{
        p: 0.5,
        gap: 0.25,
        borderRadius: "11px",
        bgcolor: "action.hover",
        "& .MuiToggleButton-root": {
          px: { xs: 1.25, sm: 1.75 },
          py: 0.6,
          border: 0,
          borderRadius: "8px !important",
          color: "text.secondary",
          fontSize: ".9rem",
          fontWeight: 600,
          lineHeight: 1.5,
          whiteSpace: "nowrap",
          textTransform: "none",
        },
        "& .MuiToggleButton-root.Mui-selected": {
          // Lighter than its surroundings, also in the dark
          bgcolor: ({ palette }) =>
            palette.mode === "dark" ? "#2a4674" : "background.paper",
          color: "text.primary",
          boxShadow: "0 1px 4px rgb(4 16 40 / .18)",
        },
      }}
    >
      {options.map((x) => (
        <ToggleButton
          key={x.value}
          value={x.value}
        >
          {x.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
