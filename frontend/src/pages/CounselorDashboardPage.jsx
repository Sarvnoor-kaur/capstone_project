import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import {
  FiUsers,
  FiBookOpen,
  FiFilter,
  FiTrash2,
  FiEdit,
  FiRefreshCw,
  FiVideo,
} from "react-icons/fi";
import ResourceForm from "../components/ResourceForm";
import MeetLinkPanel from "../components/MeetLinkPanel";
import { formatAppointmentSlot } from "../utils/formatAppointmentSlot";

const moodLabels = ["", "Very Sad", "Sad", "Okay", "Happy", "Very Happy"];

const CounselorDashboardPage = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [resources, setResources] = useState([]);
  const [students, setStudents] = useState([]);
  const [filterStatus, setFilterStatus] = useState("open");
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const [activeTab, setActiveTab] = useState("requests");
  const [studentHistory, setStudentHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [acceptingId, setAcceptingId] = useState(null);
  const [acceptErrors, setAcceptErrors] = useState({});

  const fetchRequests = async () => {
    try {
      const response = await axios.get(`/support?status=${filterStatus}`);
      setRequests(response.data);
    } catch (err) {
      console.error("Failed to fetch support requests", err);
    }
  };

  const fetchResources = async () => {
    try {
      const response = await axios.get("/resources");
      setResources(response.data);
    } catch (err) {
      console.error("Failed to fetch resources", err);
    }
  };

  const fetchStudents = async () => {
    setStudentsLoading(true);
    setStudentsError("");
    try {
      const response = await axios.get("/students/counselor");
      setStudents(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch student status", err);
      setStudentsError(
        err.response?.data?.message || "Failed to fetch students."
      );
    } finally {
      setStudentsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchRequests();
      fetchResources();
      fetchStudents();
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchRequests();
    }
  }, [filterStatus, user]);

  const handleStatusChange = async (requestId, newStatus, counselorNote) => {
    try {
      const response = await axios.put(`/support/${requestId}`, {
        status: newStatus,
        counselorNote,
      });

      setRequests(
        requests.map((req) => (req._id === requestId ? response.data : req))
      );
    } catch (err) {
      console.error("Failed to update request status", err);
    }
  };

  // Accepting a call request schedules a Google Meet for the booked slot.
  const handleAcceptCall = async (requestId) => {
    setAcceptingId(requestId);
    setAcceptErrors((previous) => ({ ...previous, [requestId]: "" }));
    try {
      const response = await axios.post(`/support/${requestId}/accept`);
      setRequests((previous) =>
        previous.map((req) => (req._id === requestId ? response.data : req))
      );
    } catch (err) {
      setAcceptErrors((previous) => ({
        ...previous,
        [requestId]:
          err.response?.data?.message ||
          "Couldn't create the Google Meet link. Please try again.",
      }));
    } finally {
      setAcceptingId(null);
    }
  };

  const handleResourceSubmit = () => {
    fetchResources();
  };

  const handleStudentHistory = async (student) => {
    if (studentHistory?.student?._id === student._id) {
      setStudentHistory(null);
      return;
    }

    setStudentHistory(null);
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await axios.get(
        `/students/counselor/${student._id}/moods`
      );
      setStudentHistory(response.data);
    } catch (err) {
      console.error("Failed to fetch shared student mood history", err);
      setHistoryError(
        err.response?.data?.message || "Failed to fetch mood history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const refreshStudents = () => {
    setStudentHistory(null);
    setHistoryError("");
    fetchStudents();
  };

  const handleResourceDelete = async (resourceId) => {
    try {
      await axios.delete(`/resources/${resourceId}`);
      setResources(resources.filter((resource) => resource._id !== resourceId));
    } catch (err) {
      console.error("Failed to delete resource", err);
    }
  };

  if (!user) {
    return <div>Please log in as a counselor.</div>;
  }

  if (user.role !== "counselor") {
    return <div>Access denied. This page is for counselors only.</div>;
  }

  return (
    <>
      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          marginBottom: "1.5rem",
          borderBottom: "2px solid var(--gray-200)",
          overflowX: "auto",
        }}
      >
        <button
          onClick={() => setActiveTab("requests")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.75rem 1.5rem",
            background: "none",
            border: "none",
            borderBottom:
              activeTab === "requests"
                ? "3px solid var(--primary-600)"
                : "3px solid transparent",
            color:
              activeTab === "requests"
                ? "var(--primary-600)"
                : "var(--text-secondary)",
            cursor: "pointer",
            fontWeight: "600",
            fontSize: "0.875rem",
            transition: "all 0.2s",
          }}
        >
          <FiUsers /> Support Requests
        </button>
        <button
          onClick={() => setActiveTab("resources")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.75rem 1.5rem",
            background: "none",
            border: "none",
            borderBottom:
              activeTab === "resources"
                ? "3px solid var(--primary-600)"
                : "3px solid transparent",
            color:
              activeTab === "resources"
                ? "var(--primary-600)"
                : "var(--text-secondary)",
            cursor: "pointer",
            fontWeight: "600",
            fontSize: "0.875rem",
            transition: "all 0.2s",
          }}
        >
          <FiBookOpen /> Manage Resources
        </button>
        <button
          onClick={() => {
            setActiveTab("students");
            refreshStudents();
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.75rem 1.5rem",
            background: "none",
            border: "none",
            borderBottom:
              activeTab === "students"
                ? "3px solid var(--primary-600)"
                : "3px solid transparent",
            color:
              activeTab === "students"
                ? "var(--primary-600)"
                : "var(--text-secondary)",
            cursor: "pointer",
            fontWeight: "600",
            fontSize: "0.875rem",
            transition: "all 0.2s",
          }}
        >
          <FiUsers /> Students
        </button>
      </div>

      {activeTab === "requests" ? (
        <div className="grid grid-cols-1" style={{ gap: "1.5rem" }}>
          <div className="card" style={{ padding: "1rem" }}>
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <FiFilter />
              <label style={{ fontWeight: "600", marginRight: "1rem" }}>
                Filter by status:
              </label>
              <select
                className="form-select"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ maxWidth: "200px" }}
              >
                <option value="">All</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiUsers /> Support Requests
              </h3>
              <p className="card-subtitle">{requests.length} requests</p>
            </div>
            {loading ? (
              <div className="text-center" style={{ padding: "2rem" }}>
                <div
                  className="loading-spinner"
                  style={{ margin: "0 auto" }}
                ></div>
              </div>
            ) : requests.length > 0 ? (
              <div className="support-requests">
                {requests.map((request) => (
                  <div key={request._id} className="support-request-item">
                    <div className="support-request-header">
                      <div>
                        <h3 className="support-request-title">
                          {request.topic}
                        </h3>
                        <p className="support-request-meta">
                          <strong>Student:</strong>{" "}
                          {request.student
                            ? `${request.student.name} (${request.student.email})`
                            : "Deleted student"}
                        </p>
                      </div>
                      <span
                        className={`badge badge-${
                          request.status === "closed"
                            ? "success"
                            : request.status === "in_progress"
                            ? "warning"
                            : "info"
                        }`}
                      >
                        {request.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="support-request-description">
                      <strong>Description:</strong> {request.description}
                    </p>

                    {request.meetLink && (
                      <MeetLinkPanel request={request} viewer="counselor" />
                    )}

                    <div style={{ marginTop: "1rem" }}>
                      <textarea
                        className="form-textarea"
                        placeholder="Counselor notes..."
                        defaultValue={request.counselorNote || ""}
                        id={`note-${request._id}`}
                        style={{ marginBottom: "0.75rem" }}
                      />
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        {request.preferredMode === "call" &&
                        request.appointmentSlot &&
                        !request.meetLink &&
                        request.status !== "closed" ? (
                          <button
                            className="btn"
                            style={{
                              fontSize: "0.875rem",
                              background: "var(--primary-600)",
                              color: "#fff",
                              opacity: acceptingId === request._id ? 0.7 : 1,
                            }}
                            onClick={() => handleAcceptCall(request._id)}
                            disabled={acceptingId === request._id}
                          >
                            <FiVideo />{" "}
                            {acceptingId === request._id
                              ? "Creating Meet link..."
                              : "Accept & create Meet link"}
                          </button>
                        ) : (
                          <button
                            className="btn btn-secondary"
                            style={{ fontSize: "0.875rem" }}
                            onClick={() =>
                              handleStatusChange(
                                request._id,
                                "in_progress",
                                document.getElementById(`note-${request._id}`)
                                  .value
                              )
                            }
                          >
                            <FiEdit /> In Progress
                          </button>
                        )}
                        <button
                          className="btn btn-success"
                          style={{ fontSize: "0.875rem" }}
                          onClick={() =>
                            handleStatusChange(
                              request._id,
                              "closed",
                              document.getElementById(`note-${request._id}`)
                                .value
                            )
                          }
                        >
                          Close
                        </button>
                      </div>
                      {acceptErrors[request._id] && (
                        <div
                          className="alert alert-error"
                          role="alert"
                          style={{ marginTop: "0.75rem", marginBottom: 0 }}
                        >
                          {acceptErrors[request._id]}
                        </div>
                      )}
                      {request.preferredMode === "call" &&
                        !request.appointmentSlot && (
                          <p
                            style={{
                              marginTop: "0.75rem",
                              fontSize: "0.8125rem",
                              color: "var(--text-tertiary)",
                            }}
                          >
                            This call request was sent without a session time,
                            so a Google Meet link can't be scheduled for it.
                          </p>
                        )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "1rem",
                        fontSize: "0.75rem",
                        color: "var(--text-tertiary)",
                        marginTop: "1rem",
                      }}
                    >
                      <span>
                        Preferred Mode:{" "}
                        {request.preferredMode.replace("_", " ")}
                      </span>
                      {request.appointmentSlot && (
                        <span>
                          Session:{" "}
                          {formatAppointmentSlot(
                            request.appointmentSlot,
                            request.appointmentTimezoneOffset
                          )}
                        </span>
                      )}
                      <span>
                        Submitted:{" "}
                        {new Date(request.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="text-center"
                style={{ padding: "2rem", color: "var(--text-secondary)" }}
              >
                <FiUsers
                  style={{
                    fontSize: "3rem",
                    marginBottom: "1rem",
                    opacity: 0.5,
                  }}
                />
                <p>No support requests found.</p>
              </div>
            )}
          </div>
        </div>
      ) : activeTab === "resources" ? (
        <div className="grid grid-cols-1" style={{ gap: "1.5rem" }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiBookOpen /> Add New Resource
              </h3>
            </div>
            <ResourceForm onResourceSubmit={handleResourceSubmit} />
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiBookOpen /> Existing Resources
              </h3>
              <p className="card-subtitle">{resources.length} resources</p>
            </div>
            {loading ? (
              <div className="text-center" style={{ padding: "2rem" }}>
                <div
                  className="loading-spinner"
                  style={{ margin: "0 auto" }}
                ></div>
              </div>
            ) : resources.length > 0 ? (
              <div className="grid grid-cols-2" style={{ gap: "1rem" }}>
                {resources.map((resource) => (
                  <div key={resource._id} className="resource-card">
                    <h3>{resource.title}</h3>
                    <span className="resource-category">
                      {resource.category}
                    </span>
                    <p className="resource-description">
                      {resource.description}
                    </p>
                    {resource.link && (
                      <a
                        href={resource.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline"
                        style={{ fontSize: "0.875rem", marginTop: "0.5rem" }}
                      >
                        View Resource
                      </a>
                    )}
                    <button
                      className="btn btn-danger"
                      style={{
                        fontSize: "0.875rem",
                        marginTop: "0.5rem",
                        width: "100%",
                      }}
                      onClick={() => handleResourceDelete(resource._id)}
                    >
                      <FiTrash2 /> Delete
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="text-center"
                style={{ padding: "2rem", color: "var(--text-secondary)" }}
              >
                <FiBookOpen
                  style={{
                    fontSize: "3rem",
                    marginBottom: "1rem",
                    opacity: 0.5,
                  }}
                />
                <p>No resources found.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1" style={{ gap: "1.5rem" }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  <FiUsers /> Student wellbeing status
                </h3>
                <p className="card-subtitle">{students.length} students</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={refreshStudents}
                disabled={studentsLoading}
              >
                <FiRefreshCw /> Refresh status
              </button>
            </div>
            <p className="body-sm text-muted" style={{ marginBottom: "1rem" }}>
              Mood details are available only when a student enables sharing in
              their profile (or has active sharing consent) and marks individual
              check-ins to share. Refresh after a student changes their sharing
              settings.
            </p>
            {studentsError && (
              <div className="alert alert-error" role="alert">
                {studentsError}
              </div>
            )}
            {studentsLoading ? (
              <div className="text-center" style={{ padding: "2rem" }}>
                <div className="loading-spinner" style={{ margin: "0 auto" }} />
              </div>
            ) : students.length > 0 ? (
              <div className="support-requests">
                {students.map((student) => {
                  const latestMood = student.latestSharedMood;
                  return (
                    <div key={student._id} className="support-request-item">
                      <div className="support-request-header">
                        <div>
                          <h3 className="support-request-title">
                            {student.name}
                          </h3>
                          <p className="support-request-meta">
                            {student.email}
                          </p>
                        </div>
                        <span
                          className={`badge badge-${
                            student.isActive ? "success" : "warning"
                          }`}
                        >
                          {student.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="support-request-description">
                        <strong>Latest shared mood:</strong>{" "}
                        {!student.canViewMood
                          ? "Private"
                          : latestMood
                            ? `${moodLabels[latestMood.mood]} · ${new Date(latestMood.date).toLocaleDateString()}`
                            : "No shared check-ins"}
                      </p>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => handleStudentHistory(student)}
                        disabled={historyLoading}
                      >
                        {studentHistory?.student?._id === student._id
                          ? "Hide mood history"
                          : "View mood history"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              !studentsError && (
                <p className="body-sm text-muted">No students found.</p>
              )
            )}
          </div>

          {historyError && (
            <div className="alert alert-error" role="alert">
              {historyError}
            </div>
          )}
          {historyLoading && (
            <div className="card text-center" style={{ padding: "2rem" }}>
              <div className="loading-spinner" style={{ margin: "0 auto" }} />
            </div>
          )}
          {studentHistory && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  Mood history: {studentHistory.student.name}
                </h3>
              </div>
              {studentHistory.canViewMood ? (
                studentHistory.entries.length > 0 ? (
                  <div className="support-requests">
                    {studentHistory.entries.map((entry) => (
                      <div key={entry._id} className="support-request-item">
                        <p>
                          <strong>
                            {moodLabels[entry.mood]}
                          </strong>
                          {" · "}
                          {new Date(entry.date).toLocaleString()}
                        </p>
                        {entry.note && (
                          <p className="support-request-description">
                            {entry.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="body-sm text-muted">
                    This student has not marked any check-ins to share.
                  </p>
                )
              ) : (
                <p className="body-sm text-muted">
                  This student has not enabled counselor access to their mood
                  data.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default CounselorDashboardPage;
