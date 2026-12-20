import { Box } from "@mui/material";

type Props = {
  values: number[];
  color: string;
};

const WIDTH = 100;
const HEIGHT = 28;

/** The shape of a number over time, without any scale. */
export default function Sparkline({ values, color }: Props) {
  const lowest = Math.min(...values, 0);
  const range = Math.max(...values, 0) - lowest || 1;
  const last = Math.max(values.length - 1, 1);
  const line = values
    .map((value, i) => {
      const x = (i / last) * WIDTH;
      const y = HEIGHT - 2 - ((value - lowest) / range) * (HEIGHT - 4);
      return `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join("");

  return (
    <Box
      component="svg"
      aria-hidden
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      sx={{ display: "block", width: "100%", height: 36, mt: "auto", pt: 1 }}
    >
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </Box>
  );
}
