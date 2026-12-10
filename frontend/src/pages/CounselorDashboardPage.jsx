import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Inbox,
  Clock3,
  BookOpen,
  Users,
  CalendarClock,
  Trash2,
  ArrowUpRight,
  RefreshCw,
  Lock,
  Video,
  Mail,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import PageHeader from "../components/ui/PageHeader";
import StatTile from "../components/ui/StatTile";
import Modal from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";
import ResourceForm from "../components/ResourceForm";
import MeetLinkPanel from "../components/MeetLinkPanel";
import { CONTACT_MODES } from "../constants/contactModes";
import { formatAppointmentSlot } from "../utils/formatAppointmentSlot";
import { getMood, MOOD_SCALE } from "../theme/chartTheme";
import { MOOD_ICONS } from "../theme/moodIcons";
import "./CounselorDashboardPage.css";

const STATUS = {
  open: { label: "Open", tone: "info" },
  in_progress: { label: "In progress", tone: "warning" },
  closed: { label: "Closed", tone: "success" },
};

const STATUS_FILTERS = [
  { id: "open", label: "Open" },
  { id: "in_progress", label: "In progress" },
  { id: "closed", label: "Closed" },
  { id: "all", label: "All" },
];

const TABS = [
  { id: "requests", label: "Support requests" },
  { id: "resources", label: "Resources" },
  { id: "students", label: "Students" },
];

const formatDate = (value, withTime = false) =>
  new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });

const MoodLabel = ({ value }) => {
  const mood = getMood(value);
  const Icon = MOOD_ICONS[mood.value];
  return (
    <span className="hub-mood">
      <Icon size={16} style={{ color: mood.color }} aria-hidden="true" />
      {mood.label}
    </span>
  );
};

/** One support request with its reply box and status actions. */
const RequestCard = ({ request, onUpdate, onAccept, onEmail }) => {
  const [note, setNote] = useState(request.counselorNote || "");
  const [saving, setSaving] = useState(null);
  const [actionError, setActionError] = useState("");
  const status = STATUS[request.status] || STATUS.open;
  const mode = CONTACT_MODES.find((m) => m.value === request.preferredMode);
  const ModeIcon = mode?.icon;
  const noteId = `note-${request._id}`;
  const noteChanged = note !== (request.counselorNote || "");
  // A booked call is accepted by creating its Google Meet, not by "Mark in progress".
  const canAccept =
    request.preferredMode === "call" && Boolean(request.appointmentSlot) && !request.meetLink && request.status !== "closed";
  // Students who chose email can get the reply in their inbox.
  const canEmail = request.preferredMode === "email" && Boolean(request.student) && request.status !== "closed";
  const emailReplies = [...(request.emailReplies || [])].reverse();

  const update = async (nextStatus, action) => {
    setSaving(action);
    setActionError("");
    await onUpdate(request, nextStatus, note);
    setSaving(null);
  };

  const accept = async () => {
    setSaving("accept");
    setActionError("");
    // Sends an unsaved reply along, since the card is replaced once the call is accepted.
    const error = await onAccept(request, noteChanged ? note : undefined);
    setSaving(null);
    if (error) setActionError(error);
  };

  const email = async () => {
    setSaving("email");
    setActionError("");
    const error = await onEmail(request, note);
    setSaving(null);
    if (error) setActionError(error);
  };

  return (
    <li className="card request-card">
      <div className="request-card__head">
        <div className="request-card__heading">
          <h3>{request.topic}</h3>
          <span className={`badge badge-${status.tone}`}>{status.label}</span>
        </div>
        <time className="request-card__date" dateTime={request.createdAt}>
          {formatDate(request.createdAt, true)}
        </time>
      </div>

      <p className="request-card__student">
        {request.student ? (
          <>
            <strong>{request.student.name}</strong>
            <a href={`mailto:${request.student.email}`}>{request.student.email}</a>
          </>
        ) : (
          <span className="text-muted">Student account deleted</span>
        )}
      </p>

      <p className="request-card__text">{request.description}</p>

      <div className="request-card__meta">
        {mode && (
          <span>
            <ModeIcon size={14} aria-hidden="true" />
            Prefers {mode.label.toLowerCase()}
          </span>
        )}
        {request.appointmentSlot && (
          <span>
            <CalendarClock size={14} aria-hidden="true" />
            {formatAppointmentSlot(request.appointmentSlot, request.appointmentTimezoneOffset)}
          </span>
        )}
      </div>

      {request.meetLink && <MeetLinkPanel request={request} viewer="counselor" />}

      {request.preferredMode === "call" && !request.appointmentSlot && (
        <p className="form-hint">
          This call request was sent without a session time, so a Google Meet link can't be scheduled for it.
        </p>
      )}

      <div className="request-card__reply">
        <label htmlFor={noteId} className="form-label">
          Response to student
        </label>
        <textarea
          id={noteId}
          className="form-textarea"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Let them know what happens next."
        />
        <p className="form-hint">
          {canEmail
            ? `Send by email sends this reply to ${request.student.email} and saves it here.`
            : "The student sees this on their Talk to a counselor page."}
        </p>
      </div>

      {emailReplies.length > 0 && (
        <ul className="request-card__emails" aria-label="Emails sent to the student">
          {emailReplies.map((reply, index) => (
            <li key={`${reply.sentAt}-${index}`}>
              <Mail size={14} aria-hidden="true" />
              <span>
                Emailed to student · {formatDate(reply.sentAt, true)}
                {reply.sentBy?.name && ` · by ${reply.sentBy.name}`}
                {reply.redirected && " · test mode: sent to the test inbox"}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="request-card__actions">
        {request.status !== "closed" && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={Boolean(saving) || !noteChanged}
            onClick={() => update(request.status, "save")}
          >
            {saving === "save" ? "Saving…" : "Save response"}
          </button>
        )}
        {request.status === "open" && !canAccept && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={Boolean(saving)}
            onClick={() => update("in_progress", "progress")}
          >
            <Clock3 size={14} aria-hidden="true" />
            {saving === "progress" ? "Updating…" : "Mark in progress"}
          </button>
        )}
        {canAccept && (
          <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(saving)} onClick={accept}>
            <Video size={14} aria-hidden="true" />
            {saving === "accept" ? "Creating Meet link…" : "Accept & create Meet link"}
          </button>
        )}
        {canEmail && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={Boolean(saving) || !note.trim()}
            onClick={email}
          >
            <Mail size={14} aria-hidden="true" />
            {saving === "email" ? "Sending…" : "Send by email"}
          </button>
        )}
        {request.status !== "closed" ? (
          <button
            type="button"
            className={`btn ${canAccept || canEmail ? "btn-secondary" : "btn-primary"} btn-sm`}
            disabled={Boolean(saving)}
            onClick={() => update("closed", "close")}
          >
            {saving === "close" ? "Closing…" : "Close request"}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={Boolean(saving)}
            onClick={() => update("in_progress", "reopen")}
          >
            {saving === "reopen" ? "Reopening…" : "Reopen"}
          </button>
        )}
      </div>

      {actionError && (
        <div className="alert alert-danger" role="alert">
          {actionError}
        </div>
      )}
    </li>
  );
};

const CounselorDashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("requests");
  const [requests, setRequests] = useState([]);
  const [requestsState, setRequestsState] = useState({ loading: true, error: "" });
  const [filterStatus, setFilterStatus] = useState("open");
  const [resources, setResources] = useState([]);
  const [resourcesState, setResourcesState] = useState({ loading: true, error: "" });
  const [students, setStudents] = useState([]);
  const [studentsState, setStudentsState] = useState({ loading: true, error: "" });
  const [studentSearch, setStudentSearch] = useState("");
  const [studentAccountFilter, setStudentAccountFilter] = useState("all");
  const [studentSharingFilter, setStudentSharingFilter] = useState("all");
  const [studentMoodFilter, setStudentMoodFilter] = useState("all");
  const [historyFor, setHistoryFor] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyState, setHistoryState] = useState({ loading: false, error: "" });
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toastNode, showToast] = useToast();

  // All requests at once, so the filter counts stay accurate.
  const fetchRequests = useCallback(
    () =>
      axios
        .get("/support")
        .then((response) => {
          setRequests(Array.isArray(response.data) ? response.data : []);
          setRequestsState({ loading: false, error: "" });
        })
        .catch((err) => {
          console.error("Failed to fetch support requests", err);
          setRequestsState({ loading: false, error: "Support requests couldn't be loaded." });
        }),
    []
  );

  const fetchResources = useCallback(
    () =>
      axios
        .get("/resources")
        .then((response) => {
          setResources(Array.isArray(response.data) ? response.data : []);
          setResourcesState({ loading: false, error: "" });
        })
        .catch((err) => {
          console.error("Failed to fetch resources", err);
          setResourcesState({ loading: false, error: "Resources couldn't be loaded." });
        }),
    []
  );

  const fetchStudents = useCallback(
    () =>
      axios
        .get("/students/counselor")
        .then((response) => {
          setStudents(Array.isArray(response.data) ? response.data : []);
          setStudentsState({ loading: false, error: "" });
        })
        .catch((err) => {
          console.error("Failed to fetch student status", err);
          setStudentsState({
            loading: false,
            error: err.response?.data?.message || "Students couldn't be loaded.",
          });
        }),
    []
  );

  const refreshStudents = () => {
    setStudentsState((s) => ({ ...s, loading: true }));
    fetchStudents();
  };

  useEffect(() => {
    if (user?.role !== "counselor") return;
    fetchRequests();
    fetchResources();
    fetchStudents();
  }, [user?.role, fetchRequests, fetchResources, fetchStudents]);

  const counts = useMemo(() => {
    const c = { open: 0, in_progress: 0, closed: 0, all: requests.length };
    requests.forEach((r) => {
      if (c[r.status] !== undefined) c[r.status] += 1;
    });
    return c;
  }, [requests]);

  const visibleRequests = useMemo(
    () => (filterStatus === "all" ? requests : requests.filter((r) => r.status === filterStatus)),
    [requests, filterStatus]
  );

  const sharingCount = students.filter((s) => s.canViewMood).length;
  const visibleStudents = useMemo(() => {
    const query = studentSearch.trim().toLocaleLowerCase();
    return students.filter((student) => {
      const matchesSearch =
        !query ||
        student.name?.toLocaleLowerCase().includes(query) ||
        student.email?.toLocaleLowerCase().includes(query);
      const matchesAccount =
        studentAccountFilter === "all" ||
        (studentAccountFilter === "active" ? student.isActive : !student.isActive);
      const matchesSharing =
        studentSharingFilter === "all" ||
        (studentSharingFilter === "sharing" ? student.canViewMood : !student.canViewMood);
      const mood = student.latestSharedMood;
      const matchesMood =
        studentMoodFilter === "all" ||
        (studentMoodFilter === "none"
          ? student.canViewMood && !mood
          : student.canViewMood && String(mood?.mood) === studentMoodFilter);
      return matchesSearch && matchesAccount && matchesSharing && matchesMood;
    });
  }, [students, studentSearch, studentAccountFilter, studentSharingFilter, studentMoodFilter]);

  const hasStudentFilters =
    studentSearch.trim() ||
    studentAccountFilter !== "all" ||
    studentSharingFilter !== "all" ||
    studentMoodFilter !== "all";

  const categories = useMemo(
    () => [...new Set(resources.map((r) => r.category).filter(Boolean))].sort(),
    [resources]
  );

  const handleUpdate = async (request, status, counselorNote) => {
    try {
      const response = await axios.put(`/support/${request._id}`, { status, counselorNote });
      setRequests((prev) => prev.map((r) => (r._id === request._id ? response.data : r)));
      const label = STATUS[status]?.label.toLowerCase();
      showToast(status === request.status ? "Response saved" : `Request marked ${label}`);
    } catch (err) {
      console.error("Failed to update request status", err);
      showToast("The request couldn't be updated. Please try again.", "error");
    }
  };

  // Accepting a call creates its Google Meet for the booked slot. Returns an error message on failure.
  const handleAccept = async (request, counselorNote) => {
    try {
      const response = await axios.post(`/support/${request._id}/accept`, { counselorNote });
      setRequests((prev) => prev.map((r) => (r._id === request._id ? response.data : r)));
      showToast(
        filterStatus === "open" ? "Call accepted. Its Google Meet link is under In progress." : "Call accepted"
      );
      return "";
    } catch (err) {
      console.error("Failed to accept call request", err);
      return err.response?.data?.message || "The Google Meet link couldn't be created. Please try again.";
    }
  };

  // Emails the reply to the student and saves it. Returns an error message on failure.
  const handleEmail = async (request, message) => {
    try {
      const response = await axios.post(`/support/${request._id}/email`, { message });
      setRequests((prev) => prev.map((r) => (r._id === request._id ? response.data : r)));
      const redirected = response.data.emailReplies?.at(-1)?.redirected;
      const movedOut = filterStatus === "open" && request.status === "open";
      showToast(
        `${redirected ? "Reply emailed to the test inbox" : "Reply emailed to the student"}${
          movedOut ? ". The request is now under In progress." : ""
        }`
      );
      return "";
    } catch (err) {
      console.error("Failed to email reply", err);
      return err.response?.data?.message || "The email couldn't be sent. Please try again.";
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await axios.delete(`/resources/${pendingDelete._id}`);
      setResources((prev) => prev.filter((r) => r._id !== pendingDelete._id));
      showToast("Resource deleted");
    } catch (err) {
      console.error("Failed to delete resource", err);
      showToast("The resource couldn't be deleted. Please try again.", "error");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const openHistory = async (student) => {
    setHistoryFor(student);
    setHistory(null);
    setHistoryState({ loading: true, error: "" });
    try {
      const response = await axios.get(`/students/counselor/${student._id}/moods`);
      setHistory(response.data);
      setHistoryState({ loading: false, error: "" });
    } catch (err) {
      console.error("Failed to fetch shared student mood history", err);
      setHistoryState({
        loading: false,
        error: err.response?.data?.message || "Mood history couldn't be loaded.",
      });
    }
  };

  if (!user || user.role !== "counselor") {
    return (
      <div className="page">
        <div className="alert alert-warning">This page is for counselors only.</div>
      </div>
    );
  }

  const tabCount = { requests: counts.open, resources: resources.length, students: students.length };

  return (
    <div className="page hub">
      <PageHeader
        eyebrow="Counselor"
        title="Counselor hub"
        subtitle="Respond to support requests, publish resources and check in on students who share their mood."
      />

      <div className="stat-grid">
        <StatTile label="Open requests" value={requestsState.loading ? "–" : counts.open} icon={Inbox} />
        <StatTile
          label="In progress"
          value={requestsState.loading ? "–" : counts.in_progress}
          icon={Clock3}
        />
        <StatTile
          label="Published resources"
          value={resourcesState.loading ? "–" : resources.length}
          icon={BookOpen}
        />
        <StatTile
          label="Students sharing mood"
          value={studentsState.loading ? "–" : sharingCount}
          meta={studentsState.loading ? null : `of ${students.length} students`}
          icon={Users}
        />
      </div>

      <div className="tabs" role="tablist" aria-label="Counselor hub sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            className="tab"
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id === "students") refreshStudents();
            }}
          >
            {tab.label}
            <span className="tab__count">{tabCount[tab.id]}</span>
          </button>
        ))}
      </div>

      {activeTab === "requests" && (
        <section id="panel-requests" role="tabpanel" aria-labelledby="tab-requests" className="hub__panel">
          <div className="hub__toolbar">
            <div className="segmented" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filterStatus === f.id}
                  className={filterStatus === f.id ? "active" : ""}
                  onClick={() => setFilterStatus(f.id)}
                >
                  {f.label} <span className="hub__count">{counts[f.id]}</span>
                </button>
              ))}
            </div>
          </div>

          {requestsState.error && (
            <div className="alert alert-danger" role="alert">
              {requestsState.error}
            </div>
          )}

          {requestsState.loading ? (
            <div className="card hub__loading">
              <span className="spinner" aria-hidden="true" />
              Loading requests…
            </div>
          ) : visibleRequests.length === 0 ? (
            !requestsState.error && (
              <div className="card empty-state">
                <span className="empty-state__icon" aria-hidden="true">
                  <Inbox size={22} />
                </span>
                <p className="empty-state__title">
                  {filterStatus === "all" ? "No requests yet" : `No ${STATUS[filterStatus].label.toLowerCase()} requests`}
                </p>
                <p className="empty-state__text">New requests from students will appear here.</p>
              </div>
            )
          ) : (
            <ul className="request-list">
              {visibleRequests.map((request) => (
                // Keyed on updatedAt so the reply box resets to the saved note after an update.
                <RequestCard
                  key={`${request._id}:${request.updatedAt}`}
                  request={request}
                  onUpdate={handleUpdate}
                  onAccept={handleAccept}
                  onEmail={handleEmail}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === "resources" && (
        <section
          id="panel-resources"
          role="tabpanel"
          aria-labelledby="tab-resources"
          className="hub__panel hub__resources"
        >
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Add a resource</h2>
                <p className="card-subtitle">Students see it in their Resources library right away.</p>
              </div>
            </div>
            <ResourceForm
              categories={categories}
              onResourceSubmit={() => {
                fetchResources();
                showToast("Resource published");
              }}
            />
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Published</h2>
                <p className="card-subtitle">
                  {resources.length} {resources.length === 1 ? "resource" : "resources"}
                </p>
              </div>
            </div>
            {resourcesState.error && (
              <div className="alert alert-danger" role="alert">
                {resourcesState.error}
              </div>
            )}
            {resourcesState.loading ? (
              <div className="hub__loading hub__loading--inline">
                <span className="spinner" aria-hidden="true" />
                Loading…
              </div>
            ) : resources.length === 0 ? (
              !resourcesState.error && (
                <div className="empty-state">
                  <span className="empty-state__icon" aria-hidden="true">
                    <BookOpen size={22} />
                  </span>
                  <p className="empty-state__title">Nothing published yet</p>
                  <p className="empty-state__text">
                    Until you add one, students see Mentovya's built-in guides.
                  </p>
                </div>
              )
            ) : (
              <ul className="hub-resources">
                {resources.map((resource) => (
                  <li key={resource._id} className="hub-resource">
                    <div className="hub-resource__body">
                      <div className="hub-resource__title">
                        <h3>{resource.title}</h3>
                        <span className="badge badge-primary">{resource.category}</span>
                      </div>
                      {resource.description && <p>{resource.description}</p>}
                      <p className="hub-resource__meta">
                        {resource.createdBy?.name ? `${resource.createdBy.name} · ` : ""}
                        {resource.createdAt && formatDate(resource.createdAt)}
                        {resource.link && (
                          <>
                            {" · "}
                            <a href={resource.link} target="_blank" rel="noopener noreferrer">
                              Open link
                              <span className="visually-hidden"> for {resource.title} (opens in a new tab)</span>
                              <ArrowUpRight size={12} aria-hidden="true" />
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm btn-danger-text"
                      aria-label={`Delete ${resource.title}`}
                      onClick={() => setPendingDelete(resource)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {activeTab === "students" && (
        <section id="panel-students" role="tabpanel" aria-labelledby="tab-students" className="hub__panel">
          <div className="card card--flush">
            <div className="card-header hub__table-header">
              <div>
                <h2 className="card-title">Students</h2>
                <p className="card-subtitle">
                  You can see a student's mood only if they've turned on sharing and marked the
                  check-in as shared.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={refreshStudents}
                disabled={studentsState.loading}
              >
                <RefreshCw size={14} aria-hidden="true" />
                Refresh
              </button>
            </div>

            {studentsState.error && (
              <div className="alert alert-danger hub__table-alert" role="alert">
                {studentsState.error}
              </div>
            )}

            {studentsState.loading && students.length === 0 ? (
              <div className="hub__loading hub__loading--inline">
                <span className="spinner" aria-hidden="true" />
                Loading students…
              </div>
            ) : students.length === 0 ? (
              !studentsState.error && (
                <div className="empty-state">
                  <p className="empty-state__title">No students yet</p>
                </div>
              )
            ) : (
              <>
                <div className="hub__student-filters">
                  <label>
                    Search students
                    <input
                      type="search"
                      className="form-input"
                      value={studentSearch}
                      onChange={(event) => setStudentSearch(event.target.value)}
                      placeholder="Name or email"
                    />
                  </label>
                  <label>
                    Account status
                    <select
                      className="form-select"
                      value={studentAccountFilter}
                      onChange={(event) => setStudentAccountFilter(event.target.value)}
                    >
                      <option value="all">All accounts</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                  <label>
                    Mood sharing
                    <select
                      className="form-select"
                      value={studentSharingFilter}
                      onChange={(event) => setStudentSharingFilter(event.target.value)}
                    >
                      <option value="all">All students</option>
                      <option value="sharing">Sharing</option>
                      <option value="private">Private</option>
                    </select>
                  </label>
                  <label>
                    Latest shared mood
                    <select
                      className="form-select"
                      value={studentMoodFilter}
                      onChange={(event) => setStudentMoodFilter(event.target.value)}
                    >
                      <option value="all">Any mood</option>
                      <option value="none">No shared check-in</option>
                      {MOOD_SCALE.map((mood) => (
                        <option key={mood.value} value={mood.value}>
                          {mood.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="hub__student-filter-summary" aria-live="polite">
                    Showing {visibleStudents.length} of {students.length} students
                    {hasStudentFilters && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setStudentSearch("");
                          setStudentAccountFilter("all");
                          setStudentSharingFilter("all");
                          setStudentMoodFilter("all");
                        }}
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>
                <div className="table-container hub__table">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Student</th>
                        <th scope="col">Account</th>
                        <th scope="col">Mood sharing</th>
                        <th scope="col">Latest shared check-in</th>
                        <th scope="col">
                          <span className="visually-hidden">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleStudents.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-muted">
                            No students match these filters.
                          </td>
                        </tr>
                      ) : (
                        visibleStudents.map((student) => {
                          const latest = student.latestSharedMood;
                          return (
                            <tr key={student._id}>
                              <td>
                                <div className="hub__student">
                                  <strong>{student.name}</strong>
                                  <span>{student.email}</span>
                                </div>
                              </td>
                              <td>
                                <span className={`badge ${student.isActive ? "badge-success" : ""}`}>
                                  {student.isActive ? "Active" : "Inactive"}
                                </span>
                              </td>
                              <td>
                                {student.canViewMood ? (
                                  <span className="badge badge-primary">Sharing</span>
                                ) : (
                                  <span className="hub__private">
                                    <Lock size={12} aria-hidden="true" />
                                    Private
                                  </span>
                                )}
                              </td>
                              <td>
                                {!student.canViewMood ? (
                                  <span className="text-muted">–</span>
                                ) : latest ? (
                                  <div className="hub__latest">
                                    <MoodLabel value={latest.mood} />
                                    <span>{formatDate(latest.date)}</span>
                                  </div>
                                ) : (
                                  <span className="text-muted">None shared yet</span>
                                )}
                              </td>
                              <td className="hub__row-action">
                                {student.canViewMood && (
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => openHistory(student)}
                                  >
                                    View history
                                    <span className="visually-hidden"> for {student.name}</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <Modal
        open={Boolean(historyFor)}
        onClose={() => setHistoryFor(null)}
        title={historyFor ? `Mood history: ${historyFor.name}` : ""}
        description="Check-ins this student chose to share, most recent first."
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setHistoryFor(null)}>
            Done
          </button>
        }
      >
        {historyState.loading ? (
          <div className="hub__loading hub__loading--inline">
            <span className="spinner" aria-hidden="true" />
            Loading…
          </div>
        ) : historyState.error ? (
          <div className="alert alert-danger" role="alert">
            {historyState.error}
          </div>
        ) : history && !history.canViewMood ? (
          <p>This student hasn't turned on mood sharing.</p>
        ) : history?.entries?.length ? (
          <ul className="hub-history">
            {history.entries.map((entry) => (
              <li key={entry._id}>
                <div className="hub-history__head">
                  <MoodLabel value={entry.mood} />
                  <time dateTime={entry.date}>{formatDate(entry.date, true)}</time>
                </div>
                {entry.note && <p>{entry.note}</p>}
              </li>
            ))}
          </ul>
        ) : (
          history && <p>This student hasn't shared any check-ins yet.</p>
        )}
      </Modal>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => !deleting && setPendingDelete(null)}
        dismissible={!deleting}
        size="sm"
        title="Delete this resource?"
        description={
          pendingDelete ? `"${pendingDelete.title}" will be removed from the student library.` : ""
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPendingDelete(null)}
              disabled={deleting}
            >
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </>
        }
      />

      {toastNode}
    </div>
  );
};

export default CounselorDashboardPage;
