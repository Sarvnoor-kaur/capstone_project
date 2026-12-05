import { useEffect, useState } from "react";
import axios from "../api/axiosClient";

const getLocalDate = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

// Contact modes where the student books a 30-minute session slot.
const SCHEDULED_MODES = ["in_person", "call"];

const SupportRequestForm = ({ onRequestSubmit }) => {
  const [timezoneOffset] = useState(() => new Date().getTimezoneOffset());
  const [formData, setFormData] = useState({
    topic: "",
    preferredMode: "email",
    description: "",
    appointmentSlot: "",
  });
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
      .get(
        `/support/slots?date=${encodeURIComponent(appointmentDate)}&timezoneOffset=${timezoneOffset}`
      )
      .then((response) => {
        if (active) {
          setAvailableSlots(
            Array.isArray(response.data.slots) ? response.data.slots : []
          );
        }
      })
      .catch((err) => {
        if (active) {
          setSlotsError(
            err.response?.data?.message || "Could not load appointment slots."
          );
        }
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appointmentDate, needsSlot]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "preferredMode") {
      setFormData((previous) => ({
        ...previous,
        preferredMode: value,
        appointmentSlot: "",
      }));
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
        ...(needsSlot
          ? {
              appointmentSlot: formData.appointmentSlot,
              timezoneOffset,
            }
          : {}),
      });
      setSuccess(true);
      setFormData({
        topic: "",
        preferredMode: "email",
        description: "",
        appointmentSlot: "",
      });

      if (onRequestSubmit) {
        onRequestSubmit();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="support-form">
      {success && (
        <div className="alert alert-success">
          Your support request has been submitted successfully!
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-group">
        <label htmlFor="topic" className="form-label">
          Topic
        </label>
        <select
          id="topic"
          name="topic"
          value={formData.topic}
          onChange={handleChange}
          className="form-select"
          required
        >
          <option value="">Select a topic</option>
          <option value="Exam stress">Exam stress</option>
          <option value="Relationship">Relationship</option>
          <option value="Family">Family</option>
          <option value="Anxiety">Anxiety</option>
          <option value="Depression">Depression</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="preferredMode" className="form-label">
          Preferred Mode of Contact
        </label>
        <select
          id="preferredMode"
          name="preferredMode"
          value={formData.preferredMode}
          onChange={handleChange}
          className="form-select"
        >
          <option value="email">Email</option>
          <option value="call">Call</option>
          <option value="in_person">In-person</option>
        </select>
      </div>

      {needsSlot && (
        <>
          {formData.preferredMode === "call" && (
            <p className="body-sm text-muted">
              Your call will take place on Google Meet. Once a counselor
              accepts your request, the meeting link will appear under Your
              Support Requests.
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
                setFormData((previous) => ({
                  ...previous,
                  appointmentSlot: "",
                }));
              }}
              className="form-input"
              required
            />
            <p className="body-sm text-muted">
              Weekday sessions are available from 9:00 a.m. to 5:00 p.m. for
              the next 30 days.
            </p>
          </div>
          <div className="form-group">
            <label htmlFor="appointmentSlot" className="form-label">
              Available 30-minute session slot
            </label>
            <select
              id="appointmentSlot"
              name="appointmentSlot"
              value={formData.appointmentSlot}
              onChange={handleChange}
              className="form-select"
              required
              disabled={slotsLoading || availableSlots.length === 0}
            >
              <option value="">
                {slotsLoading ? "Loading available slots..." : "Select a slot"}
              </option>
              {availableSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {new Date(slot).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </option>
              ))}
            </select>
            <p className="body-sm text-muted">
              Times are shown in your local timezone.
            </p>
            {slotsError ? (
              <p className="text-error" role="alert">{slotsError}</p>
            ) : (
              !slotsLoading &&
              availableSlots.length === 0 && (
                <p className="body-sm text-muted">
                  No slots are available on this date. Choose another weekday.
                </p>
              )
            )}
          </div>
        </>
      )}

      <div className="form-group">
        <label htmlFor="description" className="form-label">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Please describe your situation in detail..."
          className="form-textarea"
          required
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={
          loading ||
          slotsLoading ||
          (needsSlot && !formData.appointmentSlot)
        }
      >
        {loading ? "Submitting..." : "Submit Request"}
      </button>
    </form>
  );
};

export default SupportRequestForm;
