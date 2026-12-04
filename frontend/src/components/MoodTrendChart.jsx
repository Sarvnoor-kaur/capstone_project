import { useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, subDays, startOfDay } from "date-fns";
import ChartTooltip from "./charts/ChartTooltip";
import { CHART, axisProps, gridProps, lineDot, lineActiveDot, getMood } from "../theme/chartTheme";

/** Daily average mood over the last `days` days. Days without a check-in are gaps. */
const MoodTrendChart = ({ entries = [], days = 30, height = 280 }) => {
  const data = useMemo(() => {
    const byDay = new Map();
    entries.forEach((entry) => {
      const key = format(new Date(entry.date), "yyyy-MM-dd");
      const bucket = byDay.get(key) || [];
      bucket.push(entry.mood);
      byDay.set(key, bucket);
    });

    const today = startOfDay(new Date());
    return Array.from({ length: days }, (_, i) => {
      const date = subDays(today, days - 1 - i);
      const moods = byDay.get(format(date, "yyyy-MM-dd")) || [];
      return {
        label: format(date, "MMM d"),
        fullDate: format(date, "EEE, MMM d"),
        mood: moods.length ? Number((moods.reduce((s, m) => s + m, 0) / moods.length).toFixed(1)) : null,
        entries: moods.length,
      };
    });
  }, [entries, days]);

  if (!data.some((d) => d.mood != null)) {
    return <div className="chart-empty">No check-ins in the last {days} days.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={height} minWidth={0}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
        <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} {...axisProps} axisLine={false} padding={{ top: 8, bottom: 8 }} />
        <Tooltip
          cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
          content={
            <ChartTooltip
              titleKey="fullDate"
              render={(d) =>
                d.mood == null ? (
                  "No check-in"
                ) : (
                  <>
                    <strong>{d.mood.toFixed(1)} / 5</strong> · {getMood(d.mood).label}
                    <br />
                    {d.entries} check-in{d.entries === 1 ? "" : "s"}
                  </>
                )
              }
            />
          }
        />
        <Area
          type="linear"
          dataKey="mood"
          stroke={CHART.primary}
          strokeWidth={2}
          fill={CHART.primaryWash}
          fillOpacity={1}
          connectNulls
          dot={lineDot}
          activeDot={lineActiveDot}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

export default MoodTrendChart;
