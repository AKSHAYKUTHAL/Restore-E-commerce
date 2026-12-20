import { CalendarMonthOutlined } from "@mui/icons-material";
import { Box, Button, Popover, TextField, Typography } from "@mui/material";
import { useRef, useState, type FormEvent } from "react";
import SwitchButtons from "../components/SwitchButtons";
import {
  formatPeriod,
  getPeriodProblem,
  periods,
  toIsoDate,
  usePeriod,
} from "./usePeriod";

export default function PeriodPicker() {
  const { period, days, setDays, setDates } = usePeriod();
  const row = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [dates, setDraft] = useState(period);
  const [problem, setProblem] = useState<string>();

  const openDates = () => {
    // Starts from the days that are shown now
    setDraft(period);
    setProblem(undefined);
    setAnchor(row.current);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = getPeriodProblem(dates.from, dates.to);
    setProblem(found);
    if (found) return;
    setDates(dates);
    setAnchor(null);
  };

  const renderDate = (key: "from" | "to", label: string) => (
    <TextField
      type="date"
      label={label}
      value={dates[key]}
      onChange={(e) => setDraft({ ...dates, [key]: e.target.value })}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { max: toIsoDate(new Date()) },
      }}
    />
  );

  return (
    <Box
      ref={row}
      sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}
    >
      <SwitchButtons
        label="Period"
        value={days}
        options={periods}
        onChange={setDays}
      />
      <Button
        color="inherit"
        aria-label={days ? "Other dates" : undefined}
        aria-haspopup="dialog"
        onClick={openDates}
        sx={{
          minWidth: 44,
          px: days ? 1 : 2,
          borderRadius: "11px",
          bgcolor: days ? "action.hover" : "background.paper",
          boxShadow: days ? "none" : "0 1px 4px rgb(4 16 40 / .18)",
        }}
      >
        <CalendarMonthOutlined
          fontSize="small"
          sx={{ mr: days ? 0 : 1 }}
        />
        {!days && formatPeriod(period)}
      </Button>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": "Choose dates",
            sx: { mt: 1, p: 2.5, borderRadius: 3 },
          },
        }}
      >
        {/* The browser's own messages would hide ours */}
        <form
          noValidate
          onSubmit={handleSubmit}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { sm: "170px 170px" },
              gap: 2,
            }}
          >
            {renderDate("from", "First day")}
            {renderDate("to", "Last day")}
          </Box>
          {problem && (
            <Typography
              role="alert"
              variant="body2"
              color="error"
              sx={{ mt: 1.5 }}
            >
              {problem}
            </Typography>
          )}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{ mt: 2 }}
          >
            Show these dates
          </Button>
        </form>
      </Popover>
    </Box>
  );
}
