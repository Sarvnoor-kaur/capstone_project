import { useState } from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  CalendarCheck,
  ListChecks,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { MOOD_SCALE } from "../../theme/chartTheme";
import { MOOD_ICONS } from "../../theme/moodIcons";
import "./DailyMoodCheck.css";

const moods = MOOD_SCALE.map((m) => ({ id: m.value, ...m, icon: MOOD_ICONS[m.value] }));

const formatStat = (loading, error, value) => {
  if (loading) return "Loading…";
  if (error) return "Unavailable";
  return value;
};

const DailyMoodCheck = ({
  onMoodSubmit,
  weeklyStats,
  statsLoading = false,
  statsError = false,
  counselorSharingEnabled = false,
  sharingPreferenceLoading = false,
  sharingPreferenceError = "",
}) => {
  const [selectedMood, setSelectedMood] = useState(null);
  const [shareWithCounselor, setShareWithCounselor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleMoodClick = async (mood) => {
    setSelectedMood(mood);
    setIsSubmitting(true);
    setSubmitError("");
    try {
      if (!onMoodSubmit) {
        throw new Error("Mood check-in is unavailable.");
      }
      if (shareWithCounselor && counselorSharingEnabled) {
        await onMoodSubmit(mood, true);
      } else {
        await onMoodSubmit(mood);
      }
      setShareWithCounselor(false);
    } catch (error) {
      console.error("Failed to save mood check-in:", error);
      setSubmitError(
        error.response?.status === 409
          ? "You've already checked in today. Come back tomorrow."
          : "Your mood could not be saved. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const averageMood = weeklyStats?.weeklyAverage;
  const streak = weeklyStats?.currentStreak;
  const totalEntries = weeklyStats?.totalEntries;
  const alreadyCheckedInToday = weeklyStats?.todayMood != null;

  const stats = [
    {
      label: "Weekly average",
      icon: TrendingUp,
      value: formatStat(
        statsLoading,
        statsError,
        averageMood != null ? `${averageMood.toFixed(1)}/5` : "No data"
      ),
    },
    {
      label: "Current streak",
      icon: CalendarCheck,
      value: formatStat(
        statsLoading,
        statsError,
        streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"}` : "Not started"
      ),
    },
    {
      label: "Total check-ins",
      icon: ListChecks,
      value: formatStat(statsLoading, statsError, totalEntries ?? 0),
    },
  ];

  return (
    <div className="daily-check">
      <div className="daily-check__stats">
        {stats.map(({ label, icon: Icon, value }) => (
          <div className="stat-tile" key={label}>
            <div className="stat-tile__head">
              <span>{label}</span>
              <span className="stat-tile__icon" aria-hidden="true">
                <Icon size={16} />
              </span>
            </div>
            <p className="stat-tile__value">{value}</p>
          </div>
        ))}
      </div>
      <section className="card daily-check__card" aria-labelledby="daily-check-title">
        <div className="card-header">
          <div>
            <h2 className="card-title" id="daily-check-title">
              Daily check-in
            </h2>
            <p className="card-subtitle">How are you feeling right now?</p>
          </div>
        </div>

        {alreadyCheckedInToday ? (
          <div className="daily-check__feedback" role="status">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>You've already checked in today. Come back tomorrow.</span>
          </div>
        ) : (
          <div className="mood-picker">
            {moods.map((mood) => {
              const Icon = mood.icon;
              const selected = selectedMood?.id === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  className={`mood-choice ${selected ? "is-selected" : ""}`}
                  onClick={() => handleMoodClick(mood)}
                  disabled={isSubmitting}
                  aria-pressed={selected}
                  style={{ "--mood-color": mood.color }}
                >
                  <Icon className="mood-choice__icon" size={26} strokeWidth={1.75} aria-hidden="true" />
                  <span className="mood-choice__label">{mood.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {selectedMood && !alreadyCheckedInToday && (
          <div
            className={`daily-check__feedback ${submitError ? "is-error" : ""}`}
            aria-live="polite"
          >
            {submitError ? (
              <>
                <AlertCircle size={16} aria-hidden="true" />
                <span role="alert">{submitError}</span>
              </>
            ) : (
              <>
                {isSubmitting ? (
                  <span className="spinner daily-check__spinner" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={16} aria-hidden="true" />
                )}
                <span>
                  {isSubmitting ? "Saving your check-in..." : "Thanks for checking in."}{" "}
                  You're feeling <strong>{selectedMood.label.toLowerCase()}</strong>.
                </span>
              </>
            )}
          </div>
        )}

        <div className="daily-check__sharing">
          {sharingPreferenceLoading ? (
            <p>Loading your sharing preference…</p>
          ) : sharingPreferenceError ? (
            <p role="status">Your check-ins will stay private. {sharingPreferenceError}</p>
          ) : counselorSharingEnabled ? (
            <label className="daily-check__share-toggle">
              <input
                type="checkbox"
                checked={shareWithCounselor}
                onChange={(event) => setShareWithCounselor(event.target.checked)}
              />
              Share this check-in with my counselor
            </label>
          ) : (
            <p>
              Check-ins are private to you.{" "}
              <Link to="/profile">Turn on counselor sharing</Link> in your profile if you want
              to share selected check-ins.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default DailyMoodCheck;
