import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { format, startOfWeek, endOfWeek, subWeeks, isWithinInterval } from "date-fns";
import ChartTooltip from "./charts/ChartTooltip";
import { CHART, axisProps, gridProps, getMood } from "../theme/chartTheme";

/** Average mood for each of the last `weeks` calendar weeks (Mon–Sun). */
const WeeklyComparisonChart = ({ entries = [], weeks = 4, height = 260 }) => {
  const data = useMemo(() => {
    const now = new Date();
    return Array.from({ length: weeks }, (_, idx) => {
      const offset = weeks - 1 - idx;
      const start = startOfWeek(subWeeks(now, offset), { weekStartsOn: 1 });
      const end = endOfWeek(subWeeks(now, offset), { weekStartsOn: 1 });
      const moods = entries
        .filter((entry) => isWithinInterval(new Date(entry.date), { start, end }))
        .map((entry) => entry.mood);
      return {
        label: format(start, "MMM d"),
        range: `${offset === 0 ? "This week" : `Week of ${format(start, "MMM d")}`} (${format(start, "MMM d")} – ${format(end, "MMM d")})`,
        avgMood: moods.length ? Number((moods.reduce((s, m) => s + m, 0) / moods.length).toFixed(1)) : null,
        entries: moods.length,
      };
    });
  }, [entries, weeks]);

  if (!data.some((d) => d.avgMood != null)) {
    return <div className="chart-empty">No check-ins in the last {weeks} weeks.</div>;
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
              titleKey="range"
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

export default WeeklyComparisonChart;
