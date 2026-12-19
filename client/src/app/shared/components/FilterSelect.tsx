import { MenuItem, TextField } from "@mui/material";

type Props = {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

export default function FilterSelect({
  label,
  value,
  options,
  onChange,
}: Props) {
  return (
    <TextField
      select
      label={label}
      // Something else in the page address is shown as no filter
      value={options.some((x) => x.value === value) ? value : ""}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{
        select: { displayEmpty: true },
        inputLabel: { shrink: true },
      }}
      sx={{
        flex: { xs: "1 1 140px", sm: "0 0 170px" },
        "& .MuiOutlinedInput-root": { bgcolor: "background.paper" },
      }}
    >
      {options.map((option) => (
        <MenuItem
          key={option.value}
          value={option.value}
        >
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
