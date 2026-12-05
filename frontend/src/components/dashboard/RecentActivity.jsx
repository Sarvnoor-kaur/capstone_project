import { Link } from "react-router-dom";
import { getMood } from "../../theme/chartTheme";
import { getMoodIcon } from "../../theme/moodIcons";
import "./RecentActivity.css";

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

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return "Recently";
  const date = new Date(dateStr);
  const diff = Math.floor((Date.now() - date) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const RecentActivity = ({ moods = [], loading = false, error = "" }) => (
  <section className="card recent-activity" aria-labelledby="recent-activity-title">
    <div className="card-header">
      <div>
        <h2 className="card-title" id="recent-activity-title">
          Recent check-ins
        </h2>
        <p className="card-subtitle">Your latest five entries</p>
      </div>
      <Link to="/mood" className="btn btn-ghost btn-sm">
        View all
      </Link>
    </div>

    {loading ? (
      <p className="recent-activity__message">Loading your recent check-ins…</p>
    ) : error && moods.length === 0 ? (
      <p className="recent-activity__message" role="alert">
        Recent check-ins are unavailable right now.
      </p>
    ) : moods.length === 0 ? (
      <div className="empty-state recent-activity__empty">
        <p className="empty-state__title">No check-ins yet</p>
        <p className="empty-state__text">Your saved check-ins will appear here.</p>
      </div>
    ) : (
      <ul className="recent-activity__list">
        {moods.slice(0, 5).map((entry, index) => {
          const value = parseMoodValue(entry.mood);
          const mood = getMood(value);
          const Icon = getMoodIcon(value);
          return (
            <li key={entry._id || index} className="recent-activity__item">
              <span className="recent-activity__icon" style={{ color: mood.color }} aria-hidden="true">
                <Icon size={18} />
              </span>
              <div className="recent-activity__body">
                <p className="recent-activity__title">{mood.label}</p>
                {entry.note && <p className="recent-activity__note">{entry.note}</p>}
              </div>
              <time className="recent-activity__time" dateTime={entry.createdAt || entry.date}>
                {formatTimeAgo(entry.createdAt || entry.date)}
              </time>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);

export default RecentActivity;
