import { useState, useMemo } from "react";
import { Plus, X, TrendingUp, ListChecks, CalendarDays, CalendarCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import useMoodData from "../hooks/useMoodData";
import MoodForm from "../components/MoodForm";
import MoodList from "../components/MoodList";
import PageHeader from "../components/ui/PageHeader";
import StatTile from "../components/ui/StatTile";
import { getMood } from "../theme/chartTheme";
import "./MoodPage.css";

const DAY_MS = 24 * 60 * 60 * 1000;

const FILTERS = [
  { id: "all", label: "All" },
  { id: "30", label: "30 days" },
  { id: "7", label: "7 days" },
];

const countThisWeek = (entries) => {
  const cutoff = Date.now() - 7 * DAY_MS;
  return entries.filter((entry) => new Date(entry.date).getTime() >= cutoff).length;
};

const MoodPage = () => {
  const { user } = useAuth();
  const { entries, summary, loading, error: loadError, reload } = useMoodData(Boolean(user));
  const [showForm, setShowForm] = useState(false);
  const [range, setRange] = useState("all");
  // Set when the filter changes (an event), so rendering stays pure.
  const [cutoff, setCutoff] = useState(null);

  const weeklyAverage = summary?.weeklyAverage ?? null;
  const totalEntries = summary?.totalEntries ?? entries.length;
  const streak = summary?.currentStreak ?? 0;
  const alreadyLoggedToday = summary?.todayMood != null;
  const thisWeek = useMemo(() => countThisWeek(entries), [entries]);

  const visibleEntries = useMemo(() => {
    if (cutoff === null) return entries;
    return entries.filter((entry) => new Date(entry.date).getTime() >= cutoff);
  }, [entries, cutoff]);

  const handleMoodSubmit = () => {
    reload();
    setShowForm(false);
  };

  if (!user) {
    return <div className="alert alert-warning">Please log in to track your mood.</div>;
  }

  const statValue = (value) => (loading ? "…" : value);

  return (
    <div className="page mood-page">
      <PageHeader
        eyebrow="Wellbeing"
        title="Mood tracker"
        subtitle="Log how you feel and look back at how it has changed."
        actions={!alreadyLoggedToday && (
          <button
            type="button"
            className={`btn ${showForm ? "btn-secondary" : "btn-primary"}`}
            onClick={() => setShowForm((open) => !open)}
            aria-expanded={showForm}
            aria-controls="mood-entry-form"
          >
            {showForm ? <X size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            {showForm ? "Cancel" : "Log mood"}
          </button>
        )}
      />

      {alreadyLoggedToday && (
        <div className="alert alert-success" role="status">
          You have already logged today's mood. You can log again tomorrow.
        </div>
      )}

      <div className="stat-grid">
        <StatTile
          label="7-day average"
          icon={TrendingUp}
          value={statValue(weeklyAverage != null ? `${weeklyAverage.toFixed(1)}/5` : "—")}
          meta={weeklyAverage != null ? getMood(weeklyAverage).label : "No entries this week"}
        />
        <StatTile label="Total entries" icon={ListChecks} value={statValue(totalEntries)} meta="All time" />
        <StatTile label="Past 7 days" icon={CalendarDays} value={statValue(thisWeek)} meta="Entries" />
        <StatTile
          label="Current streak"
          icon={CalendarCheck}
          value={statValue(`${streak} ${streak === 1 ? "day" : "days"}`)}
          meta={streak > 0 ? "Consecutive days logged" : "Log today to start one"}
        />
      </div>

      {showForm && !alreadyLoggedToday && (
        <section className="card mood-page__form" id="mood-entry-form" aria-labelledby="mood-form-title">
          <div className="card-header">
            <div>
              <h2 className="card-title" id="mood-form-title">
                New entry
              </h2>
              <p className="card-subtitle">Pick a mood and add a note if you want to.</p>
            </div>
          </div>
          <MoodForm onMoodSubmit={handleMoodSubmit} />
        </section>
      )}

      <section className="card" aria-labelledby="mood-history-title">
        <div className="card-header">
          <div>
            <h2 className="card-title" id="mood-history-title">
              History
            </h2>
            <p className="card-subtitle">
              {loading
                ? "Loading…"
                : range === "all" && totalEntries > entries.length
                  ? `Your ${entries.length} most recent entries`
                  : `${visibleEntries.length} ${visibleEntries.length === 1 ? "entry" : "entries"}`}
            </p>
          </div>
          {entries.length > 0 && (
            <div className="segmented" role="group" aria-label="Date range">
              {FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={range === filter.id ? "active" : ""}
                  aria-pressed={range === filter.id}
                  onClick={() => {
                    setRange(filter.id);
                    setCutoff(filter.id === "all" ? null : Date.now() - Number(filter.id) * DAY_MS);
                  }}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="mood-page__loading">
            <span className="spinner" aria-hidden="true" />
            <p>Loading your mood history…</p>
          </div>
        ) : loadError && entries.length === 0 ? (
          <div className="alert alert-danger" role="alert">
            Your mood history could not be loaded. Refresh the page to try again.
          </div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__title">No entries yet</p>
            <p className="empty-state__text">
              Log your first mood to start building a picture of how you feel over time.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
              <Plus size={16} aria-hidden="true" />
              Log mood
            </button>
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__title">Nothing in this range</p>
            <p className="empty-state__text">Try a longer date range.</p>
          </div>
        ) : (
          <MoodList entries={visibleEntries} showAll />
        )}
      </section>
    </div>
  );
};

export default MoodPage;
