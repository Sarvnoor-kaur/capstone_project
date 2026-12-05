import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, AlertCircle } from "lucide-react";
import axios from "../api/axiosClient";
import { MOOD_SCALE } from "../theme/chartTheme";
import { MOOD_ICONS } from "../theme/moodIcons";
import "./MoodForm.css";

const MoodForm = ({ onMoodSubmit }) => {
  const [mood, setMood] = useState(3);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [shareWithCounselor, setShareWithCounselor] = useState(false);
  const [counselorSharingEnabled, setCounselorSharingEnabled] = useState(false);
  const [sharingPreferenceLoading, setSharingPreferenceLoading] = useState(true);
  const [sharingPreferenceError, setSharingPreferenceError] = useState("");

  useEffect(() => {
    let active = true;
    axios
      .get("/students/profile")
      .then((response) => {
        if (active) {
          setCounselorSharingEnabled(response.data.profile?.shareMoodWithCounselor === true);
        }
      })
      .catch((err) => {
        console.error("Failed to load mood sharing preference", err);
        if (active) {
          setSharingPreferenceError(
            "The sharing preference could not be loaded; this entry will remain private."
          );
        }
      })
      .finally(() => {
        if (active) setSharingPreferenceLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    setError("");

    try {
      await axios.post("/mood", {
        mood: Number(mood),
        note,
        shareWithCounselor: counselorSharingEnabled && shareWithCounselor,
      });
      setNote("");
      setShareWithCounselor(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      if (onMoodSubmit) onMoodSubmit();
    } catch (err) {
      console.error("Failed to save mood entry", err);
      setError(
        err.response?.status === 409
          ? "You have already logged a mood today. You can log again tomorrow."
          : "Your entry could not be saved. Please try again."
      );
      if (err.response?.status === 409 && onMoodSubmit) onMoodSubmit();
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mood-form">
      {success && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Entry saved.</span>
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <fieldset className="mood-form__fieldset">
        <legend className="form-label">How are you feeling?</legend>
        <div className="mood-picker">
          {MOOD_SCALE.map((option) => {
            const Icon = MOOD_ICONS[option.value];
            return (
              <label
                key={option.value}
                className="mood-choice"
                style={{ "--mood-color": option.color }}
              >
                <input
                  type="radio"
                  name="mood"
                  value={option.value}
                  checked={Number(mood) === option.value}
                  onChange={() => setMood(option.value)}
                />
                <Icon className="mood-choice__icon" size={26} strokeWidth={1.75} aria-hidden="true" />
                <span className="mood-choice__label">{option.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="form-group">
        <label htmlFor="note" className="form-label">
          Note <span className="mood-form__optional">(optional)</span>
        </label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What happened today, or what is on your mind?"
          rows="4"
          className="form-textarea"
          aria-describedby="note-count"
        />
        <p className="form-hint mood-form__count" id="note-count">
          {note.length} {note.length === 1 ? "character" : "characters"}
        </p>
      </div>

      <div className="mood-form__footer">
        <div className="mood-form__sharing">
          {sharingPreferenceLoading ? (
            <p>Loading your sharing preference…</p>
          ) : sharingPreferenceError ? (
            <p role="status">{sharingPreferenceError}</p>
          ) : counselorSharingEnabled ? (
            <label className="mood-form__share-toggle">
              <input
                type="checkbox"
                checked={shareWithCounselor}
                onChange={(event) => setShareWithCounselor(event.target.checked)}
              />
              Share this mood entry with my counselor
            </label>
          ) : (
            <p>
              This entry will stay private.{" "}
              <Link to="/profile">Enable counselor sharing in your profile</Link> to share
              selected entries.
            </p>
          )}
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Saving…" : "Save entry"}
        </button>
      </div>
    </form>
  );
};

export default MoodForm;
