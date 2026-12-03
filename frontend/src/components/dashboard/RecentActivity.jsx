import { motion } from "framer-motion";
import { Clock, CheckCircle } from "lucide-react";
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

const getMoodInfo = (val) => {
  const num = parseMoodValue(val);
  const map = {
    1: { emoji: "😢", label: "Very Sad", color: "#FF6B9D" },
    2: { emoji: "😔", label: "Sad", color: "#FFA502" },
    3: { emoji: "😐", label: "Okay", color: "#4FACFE" },
    4: { emoji: "😊", label: "Happy", color: "#43E97B" },
    5: { emoji: "😄", label: "Great", color: "#A99BEA" },
  };
  return map[num] || { emoji: "😊", label: "Good", color: "#43E97B" };
};

const RecentActivity = ({ moods = [], loading = false, error = "" }) => {
  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return "Recent";
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <section className="recent-activity-section">
      <div className="activity-columns">
        <motion.div
          className="activity-column"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="column-header">
            <div className="column-header-icon">
              <Clock size={20} />
            </div>
            <h3 className="column-title">Recent Mood Check-ins</h3>
          </div>

          <div className="activity-list">
            {loading ? (
              <p className="empty-subtext">Loading your recent check-ins...</p>
            ) : error && moods.length === 0 ? (
              <p className="empty-subtext" role="alert">
                Recent check-ins are unavailable right now.
              </p>
            ) : moods.length === 0 ? (
              <div className="empty-state-activity">
                <Clock size={48} className="empty-icon" />
                <p className="empty-text">No mood check-ins yet</p>
                <p className="empty-subtext">
                  Your saved check-ins will appear here.
                </p>
              </div>
            ) : (
              moods.slice(0, 5).map((entry, index) => {
                const info = getMoodInfo(entry.mood);
                return (
                  <motion.div
                    key={entry._id || index}
                    className="activity-item"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.08 }}
                  >
                    <div className="activity-item-icon">
                      <span className="activity-emoji">{info.emoji}</span>
                    </div>
                    <div className="activity-item-content">
                      <p className="activity-item-title">
                        Mood: <strong>{info.label}</strong>
                      </p>
                      {entry.note && (
                        <p className="activity-item-note">{entry.note}</p>
                      )}
                      <span className="activity-item-time">
                        {formatTimeAgo(entry.createdAt || entry.date)}
                      </span>
                    </div>
                    <CheckCircle size={16} className="activity-check" />
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default RecentActivity;
