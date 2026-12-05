import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import { CHART, MOOD_SCALE, axisProps } from "../theme/chartTheme";
import ChartTooltip from "./charts/ChartTooltip";

/**
 * How often each mood level was recorded. Horizontal bars in mood order,
 * each labelled with its count and share so colour never carries meaning alone.
 */
const MoodDistributionChart = ({ entries, height = 260 }) => {
  if (!entries || entries.length === 0) {
    return null;
  }

  const counts = MOOD_SCALE.map((m) => ({ ...m, count: 0 }));
  entries.forEach((entry) => {
    const value = Math.round(Number(entry.mood));
    if (value >= 1 && value <= 5) counts[value - 1].count += 1;
  });

  const total = counts.reduce((sum, m) => sum + m.count, 0) || 1;
  const data = [...counts].reverse().map((m) => ({
    name: m.label,
    count: m.count,
    color: m.color,
    share: Math.round((m.count / total) * 100),
  }));

  return (
    <div className="mood-distribution-chart">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 72, bottom: 4, left: 8 }}
          barCategoryGap={8}
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={88}
            {...axisProps}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: CHART.grid, opacity: 0.4 }}
            content={
              <ChartTooltip
                render={(p) => (
                  <>
                    <strong>{p.count}</strong> check-in{p.count === 1 ? "" : "s"} ({p.share}%)
                  </>
                )}
                titleKey="name"
              />
            }
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
            <LabelList
              dataKey="count"
              position="right"
              formatter={(v) => (v ? v : "")}
              style={{ fill: CHART.text, fontSize: 12, fontWeight: 600, fontFamily: CHART.fontFamily }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MoodDistributionChart;
