import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, AlertCircle } from "lucide-react";
import { getProfile, updateProfile } from "../services/profileService";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ui/Toast";
import "./AccountPages.css";

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Graduate"];

// Fields the completion score counts that a student can fill in here.
const COMPLETION_FIELDS = [
  ["studentId", "student ID"],
  ["university", "university"],
  ["department", "department"],
  ["course", "course"],
  ["yearOfStudy", "year of study"],
  ["phoneNumber", "phone number"],
  ["bio", "a short bio"],
];

const toForm = (profile = {}) => ({
  studentId: profile.studentId || "",
  university: profile.university || "",
  department: profile.department || "",
  course: profile.course || "",
  yearOfStudy: profile.yearOfStudy || "",
  phoneNumber: profile.phoneNumber || "",
  dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.split("T")[0] : "",
  bio: profile.bio || "",
  shareMoodWithCounselor: profile.shareMoodWithCounselor === true,
});

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const joinList = (items) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const formatDob = (value) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

/** A label/value pair in read mode, or the matching input in edit mode. */
const Field = ({ id, label, hint, editing, value, display, children, wide = false }) => (
  <div className={`profile-field${wide ? " profile-field--wide" : ""}`}>
    {editing ? (
      <>
        <label htmlFor={id} className="form-label">
          {label}
        </label>
        {children}
        {hint && <p className="form-hint">{hint}</p>}
      </>
    ) : (
      <>
        <dt>{label}</dt>
        <dd>{value ? display ?? value : <span className="profile-field__empty">Not added</span>}</dd>
      </>
    )}
  </div>
);

/** Name and email: shown in both modes, never editable here. */
const StaticField = ({ label, value, editing }) => (
  <div className="profile-field">
    {editing ? (
      <>
        <p className="form-label">{label}</p>
        <p className="profile-field__static">{value}</p>
      </>
    ) : (
      <>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </>
    )}
  </div>
);

/** A description list when reading, a plain grid of form fields when editing. */
const FieldList = ({ editing, children }) =>
  editing ? <div className="profile-fields">{children}</div> : <dl className="profile-fields">{children}</dl>;

const StudentProfilePage = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [completion, setCompletion] = useState(0);
  const [formData, setFormData] = useState(toForm());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toastNode, showToast] = useToast();

  useEffect(() => {
    let active = true;
    getProfile()
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setProfile(data.profile);
        setCompletion(data.completion);
        setFormData(toForm(data.profile));
      })
      .catch(() => active && setLoadError("Your profile couldn't be loaded. Refresh the page to try again."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await updateProfile(formData);
      const saved = { ...response.profile, shareMoodWithCounselor: formData.shareMoodWithCounselor };
      setProfile(saved);
      setFormData(toForm(saved));
      setCompletion(response.completion);
      setEditing(false);
      showToast("Profile saved");
    } catch (err) {
      setError(err.response?.data?.message || "Your changes couldn't be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(toForm(profile));
    setError("");
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="page account">
        <div className="card account__loading">
          <span className="spinner" aria-hidden="true" />
          Loading your profile…
        </div>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="page account">
        <PageHeader eyebrow="Account" title="Profile" />
        <div className="alert alert-danger" role="alert">
          {loadError || "Your profile couldn't be loaded."}
        </div>
      </div>
    );
  }

  const missing = COMPLETION_FIELDS.filter(([key]) => !String(profile[key] || "").trim()).map(
    ([, label]) => label
  );

  return (
    <div className="page account">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        subtitle="Your personal and academic details."
        actions={
          editing ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
                Cancel
              </button>
              <button type="submit" form="profile-form" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(true)}>
              <Pencil size={16} aria-hidden="true" />
              Edit profile
            </button>
          )
        }
      />

      <section className="card profile-summary" aria-label="Account summary">
        <div className="profile-summary__identity">
          <span className="profile-summary__avatar" aria-hidden="true">
            {initials(user?.name)}
          </span>
          <div>
            <p className="profile-summary__name">{user?.name}</p>
            <p className="profile-summary__email">{user?.email}</p>
          </div>
          <span className="badge badge-primary">Student</span>
        </div>
        <div className="profile-summary__completion">
          <div className="profile-summary__completion-row">
            <span>Profile completion</span>
            <strong>{completion}%</strong>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label="Profile completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completion}
          >
            <div className="progress__fill" style={{ width: `${completion}%` }} />
          </div>
          {missing.length > 0 && (
            <p className="profile-summary__hint">Add your {joinList(missing)} to complete your profile.</p>
          )}
        </div>
      </section>

      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form id="profile-form" className="card card--flush settings" onSubmit={handleSubmit}>
        <div className="settings__section">
          <div className="settings__intro">
            <h2>Personal details</h2>
            <p>Your name and email come from your account and can't be changed here.</p>
          </div>
          <FieldList editing={editing}>
            <StaticField label="Full name" value={user?.name} editing={editing} />
            <StaticField label="Email" value={user?.email} editing={editing} />
            <Field id="phoneNumber" label="Phone number" editing={editing} value={profile.phoneNumber}>
              <input
                id="phoneNumber"
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                className="form-input"
                autoComplete="tel"
              />
            </Field>
            <Field
              id="dateOfBirth"
              label="Date of birth"
              editing={editing}
              value={profile.dateOfBirth}
              display={profile.dateOfBirth ? formatDob(profile.dateOfBirth.split("T")[0]) : null}
            >
              <input
                id="dateOfBirth"
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="form-input"
              />
            </Field>
          </FieldList>
        </div>

        <div className="settings__section">
          <div className="settings__intro">
            <h2>Academic details</h2>
            <p>Where and what you study.</p>
          </div>
          <FieldList editing={editing}>
            <Field id="studentId" label="Student ID" editing={editing} value={profile.studentId}>
              <input
                id="studentId"
                name="studentId"
                value={formData.studentId}
                onChange={handleChange}
                className="form-input"
              />
            </Field>
            <Field id="university" label="University" editing={editing} value={profile.university}>
              <input
                id="university"
                name="university"
                value={formData.university}
                onChange={handleChange}
                className="form-input"
              />
            </Field>
            <Field id="department" label="Department" editing={editing} value={profile.department}>
              <input
                id="department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="form-input"
              />
            </Field>
            <Field id="course" label="Course or program" editing={editing} value={profile.course}>
              <input
                id="course"
                name="course"
                value={formData.course}
                onChange={handleChange}
                className="form-input"
              />
            </Field>
            <Field id="yearOfStudy" label="Year of study" editing={editing} value={profile.yearOfStudy}>
              <select
                id="yearOfStudy"
                name="yearOfStudy"
                value={formData.yearOfStudy}
                onChange={handleChange}
                className="form-select"
              >
                <option value="">Select year</option>
                {YEARS.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </Field>
          </FieldList>
        </div>

        <div className="settings__section">
          <div className="settings__intro">
            <h2>About you</h2>
            <p>A few words about yourself. Optional.</p>
          </div>
          <FieldList editing={editing}>
            <Field
              id="bio"
              label="Bio"
              editing={editing}
              value={profile.bio}
              wide
              hint={`${formData.bio.length} / 500 characters`}
            >
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                className="form-textarea"
                rows={4}
                maxLength={500}
              />
            </Field>
          </FieldList>
        </div>

        <div className="settings__section">
          <div className="settings__intro">
            <h2>Mood sharing</h2>
            <p>
              The same setting as Counselor Data Sharing on the <Link to="/consent">Consent</Link> page.
            </p>
          </div>
          <div className="settings__control">
            {editing ? (
              <label className="switch">
                <input
                  type="checkbox"
                  name="shareMoodWithCounselor"
                  checked={formData.shareMoodWithCounselor}
                  onChange={handleChange}
                />
                <span className="switch__track" aria-hidden="true" />
                <span>Let counselors see the check-ins I choose to share</span>
              </label>
            ) : (
              <p className="settings__status">
                <span className={`badge ${profile.shareMoodWithCounselor ? "badge-success" : ""}`}>
                  {profile.shareMoodWithCounselor ? "On" : "Off"}
                </span>
                Counselors {profile.shareMoodWithCounselor ? "can" : "can't"} see check-ins you mark as shared.
              </p>
            )}
            <p className="form-hint">
              Off by default. Even when it's on, counselors only see the individual check-ins you mark as
              shared.
            </p>
          </div>
        </div>

        {editing && (
          <div className="settings__footer">
            <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}
      </form>

      {toastNode}
    </div>
  );
};

export default StudentProfilePage;
