import { useMemo } from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from "date-fns";
import ChartTooltip from "./charts/ChartTooltip";
import { CHART, axisProps, gridProps, lineDot, lineActiveDot } from "../theme/chartTheme";

/** Monthly average mood with the lowest–highest range shaded behind it. */
const MonthlySummaryChart = ({ entries = [], months = 6, height = 260 }) => {
  const data = useMemo(() => {
    const now = new Date();
    return Array.from({ length: months }, (_, idx) => {
      const monthDate = subMonths(now, months - 1 - idx);
      const start = startOfMonth(monthDate);
      const end = endOfMonth(monthDate);
      const moods = entries
        .filter((entry) => isWithinInterval(new Date(entry.date), { start, end }))
        .map((entry) => entry.mood);
      const has = moods.length > 0;
      return {
        label: format(monthDate, "MMM"),
        title: format(monthDate, "MMMM yyyy"),
        avgMood: has ? Number((moods.reduce((s, m) => s + m, 0) / moods.length).toFixed(1)) : null,
        range: has ? [Math.min(...moods), Math.max(...moods)] : null,
        entries: moods.length,
      };
    });
  }, [entries, months]);

  if (!data.some((d) => d.avgMood != null)) {
    return <div className="chart-empty">No check-ins in the last {months} months.</div>;
  }

  return (
    <div className="chart-block">
      <ResponsiveContainer width="100%" height={height} minWidth={0}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} {...axisProps} axisLine={false} padding={{ top: 8, bottom: 8 }} />
          <Tooltip
            cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
            content={
              <ChartTooltip
                titleKey="title"
                render={(d) =>
                  d.avgMood == null ? (
                    "No check-ins"
                  ) : (
                    <>
                      Average <strong>{d.avgMood.toFixed(1)} / 5</strong>
                      <br />
                      Range {d.range[0]}–{d.range[1]} · {d.entries} check-in{d.entries === 1 ? "" : "s"}
                    </>
                  )
                }
              />
            }
          />
          <Area
            type="monotone"
            dataKey="range"
            stroke="none"
            fill={CHART.primary}
            fillOpacity={0.12}
            connectNulls
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="avgMood"
            stroke={CHART.primary}
            strokeWidth={2}
            connectNulls
            dot={lineDot}
            activeDot={lineActiveDot}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="chart-legend">
        <span className="chart-legend__item">
          <span className="chart-legend__line" style={{ background: CHART.primary }} />
          Average
        </span>
        <span className="chart-legend__item">
          <span className="chart-legend__swatch" style={{ background: CHART.primary, opacity: 0.2 }} />
          Lowest to highest
        </span>
      </div>
    </div>
  );
};

export default MonthlySummaryChart;
