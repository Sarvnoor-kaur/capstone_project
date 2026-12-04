/**
 * Chart colours and mark specs, kept in sync with styles/theme.css.
 * Recharts writes SVG attributes, which cannot read CSS variables, so the
 * values are mirrored here as hex.
 *
 * Mood scale: diverging (warm = low, cool = high, slate midpoint), validated
 * for colour-blind separation between neighbours. Mood marks always carry a
 * text label, because the two lightest steps sit below 3:1 on white.
 */

export const CHART = {
  primary: "#0f766e",
  primaryWash: "rgba(15, 118, 110, 0.10)",
  surface: "#ffffff",
  grid: "#e2e8f0",
  axis: "#cbd5e1",
  tick: "#64748b",
  text: "#0f172a",
  textMuted: "#64748b",
  fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

export const MOOD_SCALE = [
  { value: 1, label: "Very Sad", color: "#b93a0b" },
  { value: 2, label: "Sad", color: "#f2955f" },
  { value: 3, label: "Okay", color: "#64748b" },
  { value: 4, label: "Happy", color: "#5ea6ef" },
  { value: 5, label: "Very Happy", color: "#1b5fb5" },
];

export const getMood = (value) => {
  const rounded = Math.min(5, Math.max(1, Math.round(Number(value) || 3)));
  return MOOD_SCALE[rounded - 1];
};

/** Shared Recharts props for a quiet, consistent look. */
export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: CHART.tick, fontSize: 12, fontFamily: CHART.fontFamily },
  tickLine: false,
  tickMargin: 8,
};

export const gridProps = {
  stroke: CHART.grid,
  strokeDasharray: "0",
  vertical: false,
};

export const lineDot = { r: 4, fill: CHART.primary, stroke: CHART.surface, strokeWidth: 2 };
export const lineActiveDot = { r: 6, fill: CHART.primary, stroke: CHART.surface, strokeWidth: 2 };
