import { Box, Typography, useTheme } from "@mui/material";
import { format, parseISO } from "date-fns";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SalesPoint } from "../../../app/models/admin";
import {
  formatAxisMoney,
  formatMoney,
  formatPointDate,
  getTicks,
} from "../../../lib/salesFormat";
import { chartColors } from "./chartColors";

type Props = {
  points: SalesPoint[];
  daysPerPoint: number;
  // Left out while no sold product has a cost price
  showProfit: boolean;
};

const HEIGHT = 300;
const PADDING = { top: 12, right: 12, bottom: 30, left: 58 };
const TOOLTIP_WIDTH = 190;

export default function SalesChart({
  points,
  daysPerPoint,
  showProfit,
}: Props) {
  const { palette } = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  const last = points.length - 1;
  // Another period can have fewer points
  const active = selected === null ? null : Math.min(selected, last);
  const activePoint = active === null ? undefined : points[active];

  const colors = chartColors[palette.mode];
  const sales = { key: "sales", label: "Sales", color: colors.sales } as const;
  const profit = {
    key: "profit",
    label: "Profit",
    color: colors.profit,
  } as const;
  const series = showProfit ? [sales, profit] : [sales];

  const values = points.flatMap((point) => series.map(({ key }) => point[key]));
  const ticks = getTicks(Math.min(...values), Math.max(...values));
  const bottom = ticks[0];
  const top = ticks[ticks.length - 1];

  const plotWidth = Math.max(width - PADDING.left - PADDING.right, 1);
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const x = (index: number) =>
    PADDING.left + (index / Math.max(last, 1)) * plotWidth;
  const y = (value: number) =>
    PADDING.top + ((top - value) / (top - bottom)) * plotHeight;

  const getLine = (key: "sales" | "profit") =>
    points
      .map((point, i) => `${i ? "L" : "M"}${x(i)},${y(point[key])}`)
      .join("");

  // As many dates as fit without touching
  const labelEvery = Math.ceil(
    points.length / Math.max(Math.floor(plotWidth / 80), 1),
  );

  const select = (index: number) =>
    setSelected(Math.min(Math.max(index, 0), last));

  const selectAt = (clientX: number) => {
    const { left } = container.current!.getBoundingClientRect();
    select(Math.round(((clientX - left - PADDING.left) / plotWidth) * last));
  };

  const handleKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    select((active ?? points.length) + step);
  };

  const describe = (point: SalesPoint) =>
    `${formatPointDate(point.date, daysPerPoint)}: ${series
      .map(({ key, label }) => `${label} ${formatMoney(point[key])}`)
      .join(", ")}`;

  return (
    <>
      {showProfit && (
        <Box sx={{ display: "flex", gap: 3, mb: 1 }}>
          {series.map(({ key, label, color }) => (
            <Box
              key={key}
              sx={{ display: "flex", alignItems: "center", gap: 1 }}
            >
              <Box sx={{ width: 18, height: 2, bgcolor: color }} />
              <Typography variant="body2">{label}</Typography>
            </Box>
          ))}
        </Box>
      )}
      <Box
        ref={container}
        role="slider"
        tabIndex={0}
        aria-label={`${showProfit ? "Sales and profit" : "Sales"} over time. Use the arrow keys to read each point`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={active ?? last}
        aria-valuetext={describe(activePoint ?? points[last])}
        onPointerMove={(e) => selectAt(e.clientX)}
        onPointerDown={(e) => selectAt(e.clientX)}
        onPointerLeave={() => setSelected(null)}
        onFocus={(e) => e.target.matches(":focus-visible") && select(last)}
        onBlur={() => setSelected(null)}
        onKeyDown={handleKey}
        sx={{ position: "relative", height: HEIGHT, touchAction: "pan-y" }}
      >
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            style={{ display: "block", position: "absolute" }}
            aria-hidden
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PADDING.left}
                  x2={width - PADDING.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={tick === 0 ? palette.text.secondary : palette.divider}
                  strokeOpacity={tick === 0 ? 0.6 : 1}
                />
                <text
                  x={PADDING.left - 10}
                  y={y(tick) + 4}
                  textAnchor="end"
                  fontSize={12}
                  fill={palette.text.secondary}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatAxisMoney(tick, Math.max(top, -bottom))}
                </text>
              </g>
            ))}

            {points.map(
              (point, i) =>
                // Counted from the end, so the latest date always has a label
                (last - i) % labelEvery === 0 &&
                (i === 0 || x(i) > PADDING.left + 20) && (
                  <text
                    key={point.date}
                    x={x(i)}
                    y={HEIGHT - 8}
                    textAnchor={i === last ? "end" : "middle"}
                    fontSize={12}
                    fill={palette.text.secondary}
                  >
                    {format(parseISO(point.date), "d MMM")}
                  </text>
                ),
            )}

            <path
              d={`${getLine("sales")}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`}
              fill={colors.sales}
              fillOpacity={0.1}
            />
            {series.map(({ key, color }) => (
              <path
                key={key}
                d={getLine(key)}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {active !== null && activePoint && (
              <>
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1={PADDING.top}
                  y2={PADDING.top + plotHeight}
                  stroke={palette.text.secondary}
                />
                {series.map(({ key, color }) => (
                  <circle
                    key={key}
                    cx={x(active)}
                    cy={y(activePoint[key])}
                    r={5}
                    fill={color}
                    stroke={palette.background.paper}
                    strokeWidth={2}
                  />
                ))}
              </>
            )}
          </svg>
        )}

        {active !== null && activePoint && width > 0 && (
          <Box
            sx={{
              position: "absolute",
              top: 0,
              p: 1.5,
              borderRadius: 2,
              bgcolor: "background.default",
              boxShadow: "0 12px 28px -14px rgb(4 16 40 / .6)",
              pointerEvents: "none",
            }}
            style={{
              width: TOOLTIP_WIDTH,
              // Beside the line, on the side that has room
              left:
                x(active) + 14 + TOOLTIP_WIDTH > width
                  ? Math.max(x(active) - 14 - TOOLTIP_WIDTH, 0)
                  : x(active) + 14,
            }}
          >
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 0.5 }}
            >
              {formatPointDate(activePoint.date, daysPerPoint)}
            </Typography>
            {series.map(({ key, label, color }) => (
              <Box
                key={key}
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <Box sx={{ width: 12, height: 2, bgcolor: color }} />
                <Typography sx={{ fontWeight: 700 }}>
                  {formatMoney(activePoint[key])}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {label}
                </Typography>
              </Box>
            ))}
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {activePoint.orders}{" "}
              {activePoint.orders === 1 ? "order" : "orders"}
            </Typography>
          </Box>
        )}
      </Box>
    </>
  );
}
