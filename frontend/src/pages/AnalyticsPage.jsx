import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, TrendingUp, ListChecks, CalendarCheck, CalendarRange, BarChart3 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import useMoodData from "../hooks/useMoodData";
import PageHeader from "../components/ui/PageHeader";
import StatTile from "../components/ui/StatTile";
import MoodTrendChart from "../components/MoodTrendChart";
import MonthlySummaryChart from "../components/MonthlySummaryChart";
import WeeklyComparisonChart from "../components/WeeklyComparisonChart";
import TimeOfDayChart from "../components/TimeOfDayChart";
import MoodDistributionChart from "../components/MoodDistributionChart";
import MoodHeatmap from "../components/MoodHeatmap";
import { getMood } from "../theme/chartTheme";
import "./AnalyticsPage.css";

const recentAverage = (entries) =>
  entries.length ? entries.reduce((sum, e) => sum + e.mood, 0) / entries.length : null;

const ChartCard = ({ title, subtitle, children, className = "" }) => (
  <section className={`card analytics__card ${className}`}>
    <div className="card-header">
      <div>
        <h2 className="card-title">{title}</h2>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
);

const AnalyticsPage = () => {
  const { user } = useAuth();
  const { entries, summary, loading, error: loadError, reload } = useMoodData(Boolean(user));
  const [refreshing, setRefreshing] = useState(false);

  const recent = useMemo(() => recentAverage(entries), [entries]);
  const weeklyAverage = summary?.weeklyAverage ?? null;
  const totalEntries = summary?.totalEntries ?? entries.length;
  const streak = summary?.currentStreak ?? 0;
  const capped = totalEntries > entries.length;

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return (
    <div className="page analytics">
      <PageHeader
        eyebrow="Wellbeing"
        title="Analytics"
        subtitle="Patterns in your mood check-ins over time."
        actions={
          <button type="button" className="btn btn-secondary" onClick={refresh} disabled={loading || refreshing}>
            <RefreshCw size={16} aria-hidden="true" className={refreshing ? "analytics__spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        }
      />

      {loading ? (
        <div className="card analytics__loading">
          <span className="spinner" aria-hidden="true" />
          Loading your analytics…
        </div>
      ) : loadError && entries.length === 0 ? (
        <div className="alert alert-danger" role="alert">
          Your mood data could not be loaded. Use Refresh to try again.
        </div>
      ) : entries.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <BarChart3 size={22} />
          </span>
          <p className="empty-state__title">No data yet</p>
          <p className="empty-state__text">
            Your charts will appear here once you have logged a few moods.
          </p>
          <Link to="/mood" className="btn btn-primary">
            Log your mood
          </Link>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <StatTile
              label="7-day average"
              icon={TrendingUp}
              value={weeklyAverage != null ? `${weeklyAverage.toFixed(1)}/5` : "—"}
              meta={weeklyAverage != null ? getMood(weeklyAverage).label : "No check-ins this week"}
            />
            <StatTile
              label="Recent average"
              icon={CalendarRange}
              value={`${recent.toFixed(1)}/5`}
              meta={`Last ${entries.length} check-in${entries.length === 1 ? "" : "s"}`}
            />
            <StatTile label="Total check-ins" icon={ListChecks} value={totalEntries} meta="All time" />
            <StatTile
              label="Current streak"
              icon={CalendarCheck}
              value={`${streak} ${streak === 1 ? "day" : "days"}`}
              meta={streak > 0 ? "Consecutive days logged" : "Log today to start one"}
            />
          </div>

          {capped && (
            <p className="analytics__note">
              Charts are based on your {entries.length} most recent check-ins.
            </p>
          )}

          <ChartCard title="Daily mood" subtitle="Average of each day's check-ins over the last 30 days">
            <MoodTrendChart entries={entries} />
          </ChartCard>

          <div className="analytics__split">
            <ChartCard title="Monthly summary" subtitle="Average and range for the last 6 months">
              <MonthlySummaryChart entries={entries} />
            </ChartCard>
            <ChartCard title="Weekly average" subtitle="Last 4 weeks, Monday to Sunday">
              <WeeklyComparisonChart entries={entries} />
            </ChartCard>
          </div>

          <div className="analytics__split">
            <ChartCard title="Mood breakdown" subtitle="How often you logged each mood">
              <MoodDistributionChart entries={entries} />
            </ChartCard>
            <ChartCard title="Time of day" subtitle="Average mood by when you checked in">
              <TimeOfDayChart entries={entries} />
            </ChartCard>
          </div>

          <ChartCard title="Calendar" subtitle="Each square is one day in the last 12 weeks">
            <MoodHeatmap entries={entries} />
          </ChartCard>
        </>
      )}
    </div>
  );
};

export default AnalyticsPage;
