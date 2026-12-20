import { Box } from "@mui/material";
import { useEffect, useState } from "react";

type Props = {
  until: string;
  onEnd: () => void;
};

const pad = (value: number) => String(value).padStart(2, "0");

/** Days, hours, minutes and seconds until a moment. */
export default function Countdown({ until, onEnd }: Props) {
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(Date.parse(until) - now, 0);
  const isOver = left === 0;

  useEffect(() => {
    if (isOver) return onEnd();
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isOver, onEnd]);

  const seconds = Math.floor(left / 1000);
  const days = Math.floor(seconds / 86_400);
  const parts = [
    ...(days > 0 ? [`${days}d`] : []),
    `${pad(Math.floor(seconds / 3600) % 24)}h`,
    `${pad(Math.floor(seconds / 60) % 60)}m`,
    `${pad(seconds % 60)}s`,
  ];

  return (
    <Box
      component="span"
      // Every second would be too much to hear
      role="timer"
      aria-live="off"
      sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}
    >
      {parts.join(" ")}
    </Box>
  );
}
