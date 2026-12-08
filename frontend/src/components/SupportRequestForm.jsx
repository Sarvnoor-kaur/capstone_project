import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import axios from "../api/axiosClient";
import { useAuth } from "../context/AuthContext.jsx";
import { CONTACT_MODES } from "../constants/contactModes";

const getLocalDate = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const TOPICS = ["Exam stress", "Relationship", "Family", "Anxiety", "Depression", "Other"];

const EMPTY_FORM = { topic: "", preferredMode: "email", description: "", appointmentSlot: "" };

// Contact modes where the student books a 30-minute session slot.
const SCHEDULED_MODES = ["in_person", "call"];

const SupportRequestForm = ({ onRequestSubmit }) => {
  const { user } = useAuth();
  const [timezoneOffset] = useState(() => new Date().getTimezoneOffset());
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [appointmentDate, setAppointmentDate] = useState(getLocalDate());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const needsSlot = SCHEDULED_MODES.includes(formData.preferredMode);

  useEffect(() => {
    if (!needsSlot || !appointmentDate) {
      setAvailableSlots([]);
      setSlotsError("");
      setSlotsLoading(false);
      return undefined;
    }

    let active = true;
    setSlotsLoading(true);
    setSlotsError("");
    axios
      .get(`/support/slots?date=${encodeURIComponent(appointmentDate)}&timezoneOffset=${timezoneOffset}`)
      .then((response) => {
        if (active) setAvailableSlots(Array.isArray(response.data.slots) ? response.data.slots : []);
      })
      .catch((err) => {
        if (active) setSlotsError(err.response?.data?.message || "Available times couldn't be loaded.");
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appointmentDate, needsSlot, timezoneOffset]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSuccess(false);
    if (name === "preferredMode") {
      setFormData((previous) => ({ ...previous, preferredMode: value, appointmentSlot: "" }));
      return;
    }
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      await axios.post("/support", {
        topic: formData.topic,
        preferredMode: formData.preferredMode,
        description: formData.description,
        ...(needsSlot ? { appointmentSlot: formData.appointmentSlot, timezoneOffset } : {}),
      });
      setSuccess(true);
      setFormData(EMPTY_FORM);
      onRequestSubmit?.();
    } catch (err) {
      setError(err.response?.data?.message || "Your request couldn't be sent. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="support-request-form">
      {success && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Your request was sent. You can follow its status under Your requests.</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="topic" className="form-label">
          What would you like to talk about?
        </label>
        <select
          id="topic"
          name="topic"
          value={formData.topic}
          onChange={handleChange}
          className="form-select"
          required
        >
          <option value="">Choose a topic</option>
          {TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="form-group support-modes">
        <legend className="form-label">How should a counselor reach you?</legend>
        <div className="support-modes__options">
          {CONTACT_MODES.map((mode) => {
            const { value, label } = mode;
            const Icon = mode.icon;
            return (
            <label key={value} className="support-mode">
              <input
                type="radio"
                name="preferredMode"
                value={value}
                checked={formData.preferredMode === value}
                onChange={handleChange}
              />
              <Icon size={16} aria-hidden="true" />
              {label}
            </label>
            );
          })}
        </div>
        {formData.preferredMode === "email" && user?.email && (
          <p className="form-hint">A counselor will reply by email to {user.email}.</p>
        )}
      </fieldset>

      {needsSlot && (
        <div className="support-booking">
          {formData.preferredMode === "call" && (
            <p className="form-hint support-booking__note">
              Calls take place on Google Meet. Once a counselor accepts your request, the meeting
              link appears under Your requests.
            </p>
          )}
          <div className="form-group">
            <label htmlFor="appointmentDate" className="form-label">
              Session date
            </label>
            <input
              id="appointmentDate"
              type="date"
              value={appointmentDate}
              min={getLocalDate()}
              onChange={(event) => {
                setAppointmentDate(event.target.value);
                setFormData((previous) => ({ ...previous, appointmentSlot: "" }));
              }}
              className="form-input"
              required
            />
            <p className="form-hint">Weekdays, 9:00 a.m. to 5:00 p.m., up to 30 days ahead.</p>
          </div>

          <fieldset className="form-group">
            <legend className="form-label">Available 30-minute sessions</legend>
            {slotsLoading ? (
              <p className="form-hint" role="status">
                Loading available times…
              </p>
            ) : slotsError ? (
              <p className="form-error" role="alert">
                {slotsError}
              </p>
            ) : availableSlots.length === 0 ? (
              <p className="form-hint">No sessions are free on this date. Choose another weekday.</p>
            ) : (
              <>
                <div className="slot-grid">
                  {availableSlots.map((slot) => (
                    <label key={slot} className="slot-option">
                      <input
                        type="radio"
                        name="appointmentSlot"
                        value={slot}
                        checked={formData.appointmentSlot === slot}
                        onChange={handleChange}
                        required
                      />
                      {new Date(slot).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    </label>
                  ))}
                </div>
                <p className="form-hint">Times are shown in your local time zone.</p>
              </>
            )}
          </fieldset>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="description" className="form-label">
          Tell us a little about what's going on
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Share as much or as little as you're comfortable with."
          className="form-textarea"
          rows={5}
          required
        />
      </div>

      <div className="support-request-form__actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || slotsLoading || (needsSlot && !formData.appointmentSlot)}
        >
          {loading ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
};

export default SupportRequestForm;
