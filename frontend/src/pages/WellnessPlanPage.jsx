import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Edit3,
  Heart,
  Leaf,
  Pause,
  Play,
  Plus,
  RefreshCw,
  SkipForward,
  Trash2,
  Wind,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import {
  completePlanActivity,
  createPlanActivity,
  deletePlanActivity,
  getWellnessPlan,
  reschedulePlanActivity,
  skipPlanActivity,
  updatePlanActivity,
} from "../services/wellnessPlanService";
import "./WellnessPlanPage.css";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ACTIVITY_OPTIONS = [
  { value: "mood", label: "Mood check-in", icon: Heart },
  { value: "breathing", label: "Breathing exercise", icon: Wind },
  { value: "journal", label: "Journal session", icon: BookOpen },
  { value: "assessment", label: "Self-assessment", icon: ClipboardList },
  { value: "custom", label: "Personal goal", icon: Leaf },
];
const ASSESSMENT_TYPES = ["PHQ-9", "GAD-7", "PSS-10", "CUSTOM"];
const EMPTY_FORM = {
  title: "",
  type: "mood",
  dayOfWeek: "1",
  preferredTime: "",
  assessmentType: "PHQ-9",
};
const DAY_MS = 24 * 60 * 60 * 1000;
const EMPTY_ACTIVITIES = [];

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const fromDateKey = (dateKey) => new Date(`${dateKey}T12:00:00`);

const getSundayKey = (date = new Date()) => {
  const sunday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  sunday.setDate(sunday.getDate() - sunday.getDay());
  return toDateKey(sunday);
};

const addDays = (dateKey, amount) => {
  const date = fromDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
};

const formatDate = (dateKey, options = { month: "short", day: "numeric" }) =>
  fromDateKey(dateKey).toLocaleDateString(undefined, options);

const getActivityLink = (activity, assessments = []) => {
  if (activity.type === "mood") return "/mood";
  if (activity.type === "breathing") {
    const query = new URLSearchParams({
      planActivityId: activity.id,
      scheduledDate: activity.scheduledDate,
    });
    return `/breathing?${query.toString()}`;
  }
  if (activity.type === "journal") return "/journal";
  if (activity.type === "assessment") {
    const assessment = assessments.find(
      (item) => item.assessmentType === activity.assessmentType
    );
    return assessment
      ? `/assessments/${assessment._id}/instructions`
      : "/assessments";
  }
  return null;
};

const getStatusLabel = (activity) => {
  if (activity.status === "completed") return "Completed";
  if (activity.status === "skipped") return "Skipped";
  if (activity.rescheduled) return "Rescheduled";
  return "Planned";
};

const ActivityIcon = ({ type, size = 18 }) => {
  const Icon = ACTIVITY_OPTIONS.find((option) => option.value === type)?.icon || Leaf;
  return <Icon size={size} aria-hidden="true" />;
};

const WellnessPlanPage = () => {
  const [weekStart, setWeekStart] = useState(() => getSundayKey());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [reschedulingId, setReschedulingId] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");

  const loadPlan = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setData(await getWellnessPlan(weekStart));
    } catch (error) {
      console.error("Failed to load wellness plan:", error);
      setLoadError("Your wellness plan could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    let active = true;
    getWellnessPlan(weekStart)
      .then((response) => {
        if (active) {
          setData(response);
          setLoadError("");
        }
      })
      .catch((error) => {
        console.error("Failed to load wellness plan:", error);
        if (active) setLoadError("Your wellness plan could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [weekStart]);

  const weekActivities = data?.week?.activities ?? EMPTY_ACTIVITIES;
  const planActivities = data?.plan?.activities ?? EMPTY_ACTIVITIES;
  const pendingAssessments = data?.pendingAssessments ?? EMPTY_ACTIVITIES;
  const todayKey = toDateKey(new Date());
  const todayActivities = useMemo(
    () => weekActivities.filter((activity) => activity.date === todayKey),
    [weekActivities, todayKey]
  );
  const otherWeekActivities = todayActivities.length
    ? weekActivities.filter((activity) => activity.date !== todayKey)
    : weekActivities;
  const summary = data?.week?.summary || {
    completed: 0,
    pending: 0,
    skipped: 0,
    total: 0,
    completionRate: 0,
  };
  const weekEnd = addDays(weekStart, 6);
  const isCurrentWeek = weekStart === getSundayKey();
  const changeWeek = (nextWeek) => {
    setLoadError("");
    setLoading(true);
    setWeekStart(nextWeek);
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormOpen(false);
  };

  const beginEdit = (activity) => {
    setForm({
      title: activity.title,
      type: activity.type,
      dayOfWeek: String(activity.dayOfWeek),
      preferredTime: activity.preferredTime || "",
      assessmentType: activity.assessmentType || "PHQ-9",
    });
    setEditingId(activity.id);
    setActionError("");
    setFormOpen(true);
    document.getElementById("wellness-plan-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSaveActivity = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    const payload = {
      title: form.title.trim(),
      type: form.type,
      dayOfWeek: Number(form.dayOfWeek),
      preferredTime: form.preferredTime,
      ...(form.type === "assessment" ? { assessmentType: form.assessmentType } : {}),
    };
    try {
      if (editingId) {
        await updatePlanActivity(editingId, payload);
        setNotice("Your activity schedule was updated.");
      } else {
        await createPlanActivity(payload);
        setNotice("Activity added to your weekly plan.");
      }
      resetForm();
      await loadPlan();
    } catch (error) {
      console.error("Failed to save wellness plan activity:", error);
      setActionError(error.response?.data?.message || "The activity could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const runPlanAction = async (action, successMessage) => {
    setActionError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await loadPlan();
    } catch (error) {
      console.error("Wellness plan action failed:", error);
      setActionError(error.response?.data?.message || "That change could not be saved.");
    }
  };

  const handleReschedule = async (activity) => {
    if (!rescheduleDate) {
      setActionError("Choose a new date for this activity.");
      return;
    }
    await runPlanAction(
      () => reschedulePlanActivity(activity.id, activity.scheduledDate, rescheduleDate),
      "Activity rescheduled. Adjust your plan whenever you need to."
    );
    setReschedulingId(null);
    setRescheduleDate("");
  };

  return (
    <div className="page wellness-plan">
      <PageHeader
        eyebrow="Your wellbeing"
        title="Personal Wellness Plan"
        subtitle="A flexible weekly plan, shaped around what feels helpful to you."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (formOpen && !editingId) {
                resetForm();
              } else {
                setForm(EMPTY_FORM);
                setEditingId(null);
                setFormOpen(true);
              }
            }}
            aria-expanded={formOpen}
            aria-controls="wellness-plan-form"
          >
            <Plus size={16} aria-hidden="true" />
            Add activity
          </button>
        }
      />

      {actionError && <div className="alert alert-danger" role="alert">{actionError}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {formOpen && (
        <form className="card wellness-plan__form" id="wellness-plan-form" onSubmit={handleSaveActivity}>
          <div className="card-header">
            <div>
              <h2 className="card-title">{editingId ? "Edit activity" : "Add to your week"}</h2>
              <p className="card-subtitle">Choose a time and pace that work for you.</p>
            </div>
          </div>
          <div className="wellness-plan__form-grid">
            <label className="form-group">
              <span className="form-label">Activity or goal</span>
              <input
                className="form-input"
                maxLength={100}
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="e.g. Take a quiet moment"
                required
              />
            </label>
            <label className="form-group">
              <span className="form-label">Choose an activity</span>
              <select
                className="form-input"
                value={form.type}
                onChange={(event) => {
                  const type = event.target.value;
                  setForm((current) => ({
                    ...current,
                    type,
                    title: current.title || ACTIVITY_OPTIONS.find((option) => option.value === type)?.label || "",
                  }));
                }}
              >
                {ACTIVITY_OPTIONS.map((option) => (
                  <option value={option.value} key={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="form-group">
              <span className="form-label">Day</span>
              <select
                className="form-input"
                value={form.dayOfWeek}
                onChange={(event) => setForm((current) => ({ ...current, dayOfWeek: event.target.value }))}
              >
                {DAY_NAMES.map((day, index) => <option value={index} key={day}>{day}</option>)}
              </select>
            </label>
            <label className="form-group">
              <span className="form-label">Preferred time <span className="text-muted">(optional)</span></span>
              <input
                className="form-input"
                type="time"
                value={form.preferredTime}
                onChange={(event) => setForm((current) => ({ ...current, preferredTime: event.target.value }))}
              />
            </label>
            {form.type === "assessment" && (
              <label className="form-group">
                <span className="form-label">Assessment</span>
                <select
                  className="form-input"
                  value={form.assessmentType}
                  onChange={(event) => setForm((current) => ({ ...current, assessmentType: event.target.value }))}
                >
                  {ASSESSMENT_TYPES.map((type) => <option value={type} key={type}>{type}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="wellness-plan__form-actions">
            <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add to plan"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card wellness-plan__loading" role="status">
          <span className="spinner" aria-hidden="true" />
          Loading your plan…
        </div>
      ) : loadError ? (
        <div className="card wellness-plan__empty">
          <p className="wellness-plan__empty-title">We couldn’t load your plan</p>
          <button type="button" className="btn btn-secondary" onClick={loadPlan}>
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : (
        <>
          <section className="wellness-plan__overview" aria-label="Weekly progress">
            <article className="card wellness-plan__progress">
              <div className="wellness-plan__progress-top">
                <div>
                  <p className="wellness-plan__eyebrow">This week</p>
                  <h2>{summary.completed} {summary.completed === 1 ? "activity" : "activities"} completed</h2>
                  <p>{summary.pending
                    ? `${summary.pending} planned for whenever you're ready.`
                    : summary.total
                      ? "You’ve reached the end of this week’s plan."
                      : "Add an activity to create a plan that feels right for you."}</p>
                </div>
                <span className="wellness-plan__progress-icon" aria-hidden="true"><Leaf size={22} /></span>
              </div>
              <div
                className="wellness-plan__progress-track"
                role="progressbar"
                aria-label="Weekly planned activities completed"
                aria-valuemin={0}
                aria-valuemax={summary.total || 1}
                aria-valuenow={summary.completed}
              >
                <span style={{ width: `${summary.completionRate}%` }} />
              </div>
              <p className="wellness-plan__progress-note">
                {summary.total ? "A flexible snapshot of your week, not a score." : "There’s no rush—make this plan your own."}
                {summary.skipped ? ` · ${summary.skipped} skipped without affecting your progress` : ""}
              </p>
            </article>
            <article className="wellness-plan__gentle-note">
              <Heart size={20} aria-hidden="true" />
              <p>Your plan is here to support you, not add pressure. Change or skip anything that doesn’t fit.</p>
            </article>
          </section>

          <section className="card wellness-plan__week" aria-labelledby="week-heading">
            <div className="wellness-plan__section-heading">
              <div>
                <h2 className="card-title" id="week-heading">Your week</h2>
                <p className="card-subtitle">{formatDate(weekStart)} – {formatDate(weekEnd, { month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
              <div className="wellness-plan__week-nav" aria-label="Choose week">
                <button type="button" className="btn btn-secondary btn-icon" aria-label="Previous week" onClick={() => changeWeek((current) => addDays(current, -7))}>
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => changeWeek(getSundayKey())} disabled={isCurrentWeek}>This week</button>
                <button type="button" className="btn btn-secondary btn-icon" aria-label="Next week" onClick={() => changeWeek((current) => addDays(current, 7))}>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            {todayActivities.length > 0 && (
              <div className="wellness-plan__today" aria-labelledby="today-heading">
                <div className="wellness-plan__today-title">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <h3 id="today-heading">Today</h3>
                </div>
                <ul className="wellness-plan__activity-list">
                  {todayActivities.map((activity) => (
                    <ActivityCard
                      key={`${activity.id}-${activity.scheduledDate}`}
                      activity={activity}
                      assessments={pendingAssessments}
                      reschedulingId={reschedulingId}
                      rescheduleDate={rescheduleDate}
                      setReschedulingId={setReschedulingId}
                      setRescheduleDate={setRescheduleDate}
                      onComplete={() => runPlanAction(
                        () => completePlanActivity(activity.id, activity.scheduledDate),
                        "Activity marked complete. Thanks for making time for yourself."
                      )}
                      onSkip={() => runPlanAction(
                        () => skipPlanActivity(activity.id, activity.scheduledDate),
                        "Activity skipped. You can adjust your plan whenever you like."
                      )}
                      onReschedule={() => handleReschedule(activity)}
                      setActionError={setActionError}
                    />
                  ))}
                </ul>
              </div>
            )}

            <div className="wellness-plan__week-list">
              <h3 className="wellness-plan__subheading">
                {todayActivities.length ? "More this week" : "Planned activities"}
              </h3>
              <ul className="wellness-plan__activity-list">
              {weekActivities.length === 0 ? (
                <li className="wellness-plan__empty">
                  <p className="wellness-plan__empty-title">No activities planned for this week</p>
                  <p className="wellness-plan__empty-text">Start with one small thing that feels manageable.</p>
                  <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
                    <Plus size={16} aria-hidden="true" /> Add an activity
                  </button>
                </li>
              ) : otherWeekActivities.length === 0 ? (
                <li className="wellness-plan__empty-text">No other activities are scheduled this week.</li>
              ) : otherWeekActivities.map((activity) => (
                <ActivityCard
                  key={`${activity.id}-${activity.scheduledDate}`}
                  activity={activity}
                  assessments={pendingAssessments}
                  reschedulingId={reschedulingId}
                  rescheduleDate={rescheduleDate}
                  setReschedulingId={setReschedulingId}
                  setRescheduleDate={setRescheduleDate}
                  onComplete={() => runPlanAction(
                    () => completePlanActivity(activity.id, activity.scheduledDate),
                    "Activity marked complete. Thanks for making time for yourself."
                  )}
                  onSkip={() => runPlanAction(
                    () => skipPlanActivity(activity.id, activity.scheduledDate),
                    "Activity skipped. You can adjust your plan whenever you like."
                  )}
                  onReschedule={() => handleReschedule(activity)}
                  setActionError={setActionError}
                />
              ))}
              </ul>
            </div>
          </section>

          <section className="wellness-plan__lower-grid">
            <div className="card wellness-plan__schedule" aria-labelledby="schedule-heading">
              <div className="card-header">
                <div>
                  <h2 className="card-title" id="schedule-heading">Weekly schedule</h2>
                  <p className="card-subtitle">Pause, edit or remove activities at any time.</p>
                </div>
              </div>
              {planActivities.length ? (
                <ul className="wellness-plan__schedule-list">
                  {planActivities.map((activity) => (
                    <li className={`wellness-plan__schedule-item ${activity.paused ? "is-paused" : ""}`} key={activity.id}>
                      <span className="wellness-plan__activity-icon"><ActivityIcon type={activity.type} /></span>
                      <span className="wellness-plan__schedule-info">
                        <strong>{activity.title}</strong>
                        <span>{DAY_NAMES[activity.dayOfWeek]}{activity.preferredTime ? ` · ${activity.preferredTime}` : ""}{activity.paused ? " · Paused" : ""}</span>
                      </span>
                      <span className="wellness-plan__schedule-actions">
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => beginEdit(activity)} aria-label={`Edit ${activity.title}`}>
                          <Edit3 size={15} aria-hidden="true" />
                        </button>
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => runPlanAction(
                          () => updatePlanActivity(activity.id, { paused: !activity.paused }),
                          activity.paused ? "Activity resumed." : "Activity paused. You can resume it whenever you’re ready."
                        )} aria-label={activity.paused ? `Resume ${activity.title}` : `Pause ${activity.title}`}>
                          {activity.paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
                        </button>
                        <button type="button" className="btn btn-ghost btn-icon wellness-plan__delete" onClick={() => runPlanAction(
                          () => deletePlanActivity(activity.id),
                          "Activity removed from your schedule."
                        )} aria-label={`Remove ${activity.title}`}>
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="wellness-plan__empty-text">Your weekly schedule will appear here after you add an activity.</p>
              )}
            </div>

            <aside className="card wellness-plan__assessments" aria-labelledby="assessment-heading">
              <div className="card-header">
                <div>
                  <h2 className="card-title" id="assessment-heading">Available check-ins</h2>
                  <p className="card-subtitle">Optional screenings already in Mentovya.</p>
                </div>
              </div>
              {pendingAssessments.length ? (
                <>
                  <ul className="wellness-plan__assessment-list">
                    {pendingAssessments.slice(0, 3).map((assessment) => (
                      <li key={assessment._id}>
                        <span><ClipboardList size={16} aria-hidden="true" /></span>
                        <div><strong>{assessment.assessmentType}</strong><small>{assessment.name}</small></div>
                      </li>
                    ))}
                  </ul>
                  <Link to="/assessments" className="btn btn-secondary btn-block">View assessments</Link>
                  <p className="wellness-plan__disclaimer">Screening tools support reflection; they aren’t a diagnosis.</p>
                </>
              ) : (
                <p className="wellness-plan__empty-text">No pending assessments right now. You can revisit them any time.</p>
              )}
            </aside>
          </section>
        </>
      )}
    </div>
  );
};

const ActivityCard = ({
  activity,
  assessments,
  reschedulingId,
  rescheduleDate,
  setReschedulingId,
  setRescheduleDate,
  onComplete,
  onSkip,
  onReschedule,
  setActionError,
}) => {
  const isRescheduling = reschedulingId === `${activity.id}-${activity.scheduledDate}`;
  const destination = getActivityLink(activity, assessments);
  const availableAssessment = activity.type === "assessment" && activity.assessmentType;
  const todayKey = toDateKey(new Date());

  return (
    <li className={`wellness-plan__activity ${activity.status === "completed" ? "is-completed" : ""}`}>
      <span className="wellness-plan__activity-icon"><ActivityIcon type={activity.type} /></span>
      <div className="wellness-plan__activity-main">
        <div className="wellness-plan__activity-top">
          <div>
            <h3>{activity.title}</h3>
            <p>
              {formatDate(activity.date, { weekday: "long", month: "short", day: "numeric" })}
              {activity.preferredTime && <><span aria-hidden="true"> · </span><Clock3 size={13} aria-hidden="true" /> {activity.preferredTime}</>}
              {availableAssessment && ` · ${activity.assessmentType}`}
            </p>
          </div>
          <span className={`wellness-plan__status is-${activity.status}`}>{getStatusLabel(activity)}</span>
        </div>
        <div className="wellness-plan__activity-actions">
          {destination && activity.status !== "completed" && (
            <Link to={destination} className="btn btn-secondary btn-sm">
              Open activity <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
          {activity.type === "custom" && activity.status === "pending" && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onComplete}>
              <Check size={14} aria-hidden="true" /> Mark complete
            </button>
          )}
          {activity.status === "pending" && (
            <>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onSkip}>
                <SkipForward size={14} aria-hidden="true" /> Skip
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  const key = `${activity.id}-${activity.scheduledDate}`;
                  setReschedulingId(isRescheduling ? null : key);
                  setRescheduleDate(activity.date);
                  setActionError("");
                }}
                aria-expanded={isRescheduling}
              >
                <RefreshCw size={14} aria-hidden="true" /> Reschedule
              </button>
            </>
          )}
        </div>
        {isRescheduling && (
          <div className="wellness-plan__reschedule">
            <label className="form-group">
              <span className="form-label">Choose another date</span>
              <input
                className="form-input"
                type="date"
                min={todayKey}
                value={rescheduleDate}
                onChange={(event) => setRescheduleDate(event.target.value)}
              />
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={onReschedule}>Save new date</button>
          </div>
        )}
      </div>
    </li>
  );
};

export default WellnessPlanPage;
