import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import ChartTooltip from "./charts/ChartTooltip";
import { CHART, axisProps, gridProps, getMood } from "../theme/chartTheme";

const SLOTS = [
  { label: "Morning", hours: "6 am – 12 pm", match: (h) => h >= 6 && h < 12 },
  { label: "Afternoon", hours: "12 – 6 pm", match: (h) => h >= 12 && h < 18 },
  { label: "Evening", hours: "6 – 10 pm", match: (h) => h >= 18 && h < 22 },
  { label: "Night", hours: "10 pm – 6 am", match: (h) => h >= 22 || h < 6 },
];

/** Average mood by the time of day the check-in was made. */
const TimeOfDayChart = ({ entries = [], height = 260 }) => {
  const data = useMemo(
    () =>
      SLOTS.map((slot) => {
        const moods = entries
          .filter((entry) => slot.match(new Date(entry.date).getHours()))
          .map((entry) => entry.mood);
        return {
          label: slot.label,
          title: `${slot.label} (${slot.hours})`,
          avgMood: moods.length ? Number((moods.reduce((s, m) => s + m, 0) / moods.length).toFixed(1)) : null,
          entries: moods.length,
        };
      }),
    [entries]
  );

  if (!data.some((d) => d.avgMood != null)) {
    return <div className="chart-empty">No check-ins yet.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={height} minWidth={0}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} {...axisProps} axisLine={false} />
        <Tooltip
          cursor={{ fill: CHART.grid, opacity: 0.4 }}
          content={
            <ChartTooltip
              titleKey="title"
              render={(d) =>
                d.avgMood == null ? (
                  "No check-ins"
                ) : (
                  <>
                    <strong>{d.avgMood.toFixed(1)} / 5</strong> · {getMood(d.avgMood).label}
                    <br />
                    {d.entries} check-in{d.entries === 1 ? "" : "s"}
                  </>
                )
              }
            />
          }
        />
        <Bar dataKey="avgMood" fill={CHART.primary} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
          <LabelList
            dataKey="avgMood"
            formatter={(v) => (v == null ? "" : Number(v).toFixed(1))}
            position="top"
            offset={6}
            fill={CHART.text}
            fontSize={12}
            fontWeight={500}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default TimeOfDayChart;
