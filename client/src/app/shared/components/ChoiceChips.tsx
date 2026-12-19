import { Box, Chip } from "@mui/material";

type Props<T extends string | number> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

/** A row of chips of which one is selected. */
export default function ChoiceChips<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: Props<T>) {
  return (
    <Box
      role="group"
      aria-label={label}
      sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Chip
            key={option.value}
            label={option.label}
            aria-pressed={isSelected}
            variant={isSelected ? "filled" : "outlined"}
            onClick={() => onChange(option.value)}
            sx={{
              height: 38,
              px: 0.5,
              borderRadius: 999,
              fontSize: ".95rem",
              fontWeight: 600,
              ...(isSelected && {
                bgcolor: "text.primary",
                color: "background.default",
                "&:hover, &:focus": { bgcolor: "text.secondary" },
              }),
            }}
          />
        );
      })}
    </Box>
  );
}
