import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import MoodDistributionChart from "../MoodDistributionChart";
import ChartTooltip from "../charts/ChartTooltip";
import { CHART, axisProps, gridProps, lineDot, lineActiveDot, getMood } from "../../theme/chartTheme";
import "./MoodAnalytics.css";

const parseMoodValue = (val) => {
  if (typeof val === "number") return val;
  if (!val) return 3;
  const num = parseInt(val, 10);
  if (!isNaN(num) && num >= 1 && num <= 5) return num;
  const str = String(val).toLowerCase();
  const map = {
    "very sad": 1,
    sad: 2,
    okay: 3,
    good: 4,
    happy: 4,
    great: 5,
    "very happy": 5,
    calm: 4,
    anxious: 2,
    stressed: 1,
  };
  return map[str] || 3;
};

const processMoodData = (moods, now) => {
  if (!moods.length) return [];
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dayStr = date.toLocaleDateString("en-US", { weekday: "short" });
    const dateStr = date.toISOString().split("T")[0];
    const dayMoods = moods.filter((mood) => {
      const rawDate = mood.createdAt || mood.date;
      if (!rawDate) return false;
      const parsedDate = new Date(rawDate);
      if (isNaN(parsedDate.getTime())) return false;
      return parsedDate.toISOString().split("T")[0] === dateStr;
    });

    const avgScore =
      dayMoods.length > 0
        ? dayMoods.reduce((sum, mood) => {
            const value = mood.score || parseMoodValue(mood.mood);
            return sum + value;
          }, 0) / dayMoods.length
        : null;

    last7Days.push({
      day: dayStr,
      score: avgScore ? parseFloat(avgScore.toFixed(1)) : null,
      entries: dayMoods.length,
    });
  }
  return last7Days;
};

const getWeeklyStats = (moodData) => {
  const empty = { avg: "0", highest: "0", entries: 0, trend: "neutral" };
  if (!moodData.length) return empty;

  const validDays = moodData.filter((d) => d.score !== null);
  if (!validDays.length) return empty;

  const avg = validDays.reduce((s, d) => s + d.score, 0) / validDays.length;
  const highest = Math.max(...validDays.map((d) => d.score));
  const entries = moodData.reduce((s, d) => s + d.entries, 0);

  const firstHalf = validDays.slice(0, Math.ceil(validDays.length / 2));
  const secondHalf = validDays.slice(Math.ceil(validDays.length / 2));
  const firstAvg = firstHalf.reduce((s, d) => s + d.score, 0) / (firstHalf.length || 1);
  const secondAvg = secondHalf.reduce((s, d) => s + d.score, 0) / (secondHalf.length || 1);
  // A trend needs at least two days with check-ins to compare.
  const trend =
    validDays.length < 2
      ? "neutral"
      : secondAvg > firstAvg
        ? "up"
        : secondAvg < firstAvg
          ? "down"
          : "neutral";

  return { avg: avg.toFixed(1), highest: highest.toFixed(1), entries, trend };
};

const TREND = {
  up: { icon: TrendingUp, label: "Improving" },
  down: { icon: TrendingDown, label: "Dipping" },
  neutral: { icon: Minus, label: "Steady" },
};

const VIEWS = [
  { id: "trend", label: "Trend" },
  { id: "bar", label: "Check-ins" },
  { id: "breakdown", label: "Breakdown" },
];

const MoodAnalytics = ({ moods = [], loading = false, error = "", action = null }) => {
  const [activeChart, setActiveChart] = useState("trend");
  const [today] = useState(() => new Date());
  const moodData = useMemo(() => processMoodData(moods, today), [moods, today]);
  const stats = getWeeklyStats(moodData);
  const trend = TREND[stats.trend];
  const TrendIcon = trend.icon;
  const hasData = stats.entries > 0;

  return (
    <section
      id="mood-analytics-section"
      className="card mood-analytics"
      data-section="mood-analytics-section"
      aria-labelledby="mood-analytics-title"
    >
      <div className="card-header">
        <div>
          <h2 className="card-title" id="mood-analytics-title">
            Mood this week
          </h2>
          <p className="card-subtitle">Your check-ins over the last 7 days</p>
        </div>
        <div className="mood-analytics__controls">
          <div className="segmented" role="group" aria-label="Chart view">
            {VIEWS.map((view) => (
              <button
                key={view.id}
                type="button"
                className={activeChart === view.id ? "active" : ""}
                aria-pressed={activeChart === view.id}
                onClick={() => setActiveChart(view.id)}
              >
                {view.label}
              </button>
            ))}
          </div>
          {action}
        </div>
      </div>

      <dl className="mood-analytics__stats">
        <div>
          <dt>Weekly average</dt>
          <dd>{hasData ? `${stats.avg} / 5` : "—"}</dd>
        </div>
        <div>
          <dt>Best day</dt>
          <dd>{hasData ? `${stats.highest} / 5` : "—"}</dd>
        </div>
        <div>
          <dt>Check-ins</dt>
          <dd>{stats.entries}</dd>
        </div>
        <div>
          <dt>Trend</dt>
          <dd className={`mood-analytics__trend is-${stats.trend}`}>
            {hasData ? (
              <>
                <TrendIcon size={16} aria-hidden="true" /> {trend.label}
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>

      <div className="mood-analytics__chart">
        {loading ? (
          <div className="chart-empty">Loading your mood trends…</div>
        ) : error && moods.length === 0 ? (
          <div className="chart-empty" role="alert">
            Mood trends are unavailable right now.
          </div>
        ) : !hasData ? (
          <div className="chart-empty">Your mood trend will appear after your first check-in.</div>
        ) : activeChart === "trend" ? (
          <ResponsiveContainer width="100%" height={260} minWidth={0}>
            <AreaChart data={moodData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="day" {...axisProps} />
              <YAxis
                domain={[1, 5]}
                ticks={[1, 2, 3, 4, 5]}
                {...axisProps}
                axisLine={false}
                padding={{ top: 8, bottom: 8 }}
              />
              <Tooltip
                cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
                content={
                  <ChartTooltip
                    render={(d) =>
                      d.score == null ? (
                        "No check-in"
                      ) : (
                        <>
                          <strong>{d.score} / 5</strong> · {getMood(d.score).label}
                        </>
                      )
                    }
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="score"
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
        ) : activeChart === "bar" ? (
          <ResponsiveContainer width="100%" height={260} minWidth={0}>
            <BarChart data={moodData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="day" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} axisLine={false} />
              <Tooltip
                cursor={{ fill: CHART.grid, opacity: 0.4 }}
                content={
                  <ChartTooltip
                    render={(d) => (
                      <>
                        <strong>{d.entries}</strong> check-in{d.entries === 1 ? "" : "s"}
                      </>
                    )}
                  />
                }
              />
              <Bar
                dataKey="entries"
                fill={CHART.primary}
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <MoodDistributionChart entries={moods} height={240} />
        )}
      </div>
    </section>
  );
};

export default MoodAnalytics;
