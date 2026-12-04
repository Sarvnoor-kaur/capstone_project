import { getMood } from "../theme/chartTheme";
import { getMoodIcon } from "../theme/moodIcons";
import "./MoodList.css";

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const formatDay = (date) => {
  const today = startOfDay(new Date());
  const days = Math.round((today - startOfDay(date)) / (24 * 60 * 60 * 1000));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
};

const formatTime = (date) =>
  date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const MoodList = ({ entries, showAll = false }) => {
  if (!entries || entries.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state__title">No mood entries yet</p>
        <p className="empty-state__text">Your saved entries will appear here.</p>
      </div>
    );
  }

  const displayEntries = showAll ? entries : entries.slice(0, 5);
  const hidden = entries.length - displayEntries.length;

  return (
    <>
      <ul className="mood-history">
        {displayEntries.map((entry) => {
          const mood = getMood(entry.mood);
          const Icon = getMoodIcon(entry.mood);
          const date = new Date(entry.date);
          return (
            <li key={entry._id} className="mood-history__item">
              <span className="mood-history__icon" style={{ color: mood.color }} aria-hidden="true">
                <Icon size={18} />
              </span>
              <div className="mood-history__body">
                <div className="mood-history__head">
                  <p className="mood-history__label">{mood.label}</p>
                  {entry.shareWithCounselor && (
                    <span className="badge badge-info">Shared with counselor</span>
                  )}
                </div>
                {entry.note && <p className="mood-history__note">{entry.note}</p>}
              </div>
              <time className="mood-history__time" dateTime={entry.date}>
                <span>{formatDay(date)}</span>
                <span>{formatTime(date)}</span>
              </time>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <p className="mood-history__more">
          {hidden} more {hidden === 1 ? "entry" : "entries"}
        </p>
      )}
    </>
  );
};

export default MoodList;
