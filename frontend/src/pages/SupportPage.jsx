import { useCallback, useEffect, useState } from "react";
import { MessageSquare, CalendarClock, AlertTriangle, Clock3, Mail, Phone } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import PageHeader from "../components/ui/PageHeader";
import SupportRequestForm from "../components/SupportRequestForm";
import MeetLinkPanel from "../components/MeetLinkPanel";
import { CONTACT_MODES } from "../constants/contactModes";
import { formatAppointmentSlot } from "../utils/formatAppointmentSlot";
import "./SupportPage.css";

const STATUS = {
  open: { label: "Open", tone: "info" },
  in_progress: { label: "In progress", tone: "warning" },
  closed: { label: "Closed", tone: "success" },
};

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const RequestItem = ({ request }) => {
  const status = STATUS[request.status] || { label: request.status, tone: "info" };
  const mode = CONTACT_MODES.find((m) => m.value === request.preferredMode);
  const ModeIcon = mode?.icon;
  const awaitingMeetLink =
    request.preferredMode === "call" && request.appointmentSlot && !request.meetLink && request.status !== "closed";
  const lastEmail = request.emailReplies?.at(-1);

  return (
    <li className="support-item">
      <div className="support-item__head">
        <div>
          <h3 className="support-item__title">{request.topic}</h3>
          <p className="support-item__date">
            Sent <time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time>
          </p>
        </div>
        <span className={`badge badge-${status.tone}`}>{status.label}</span>
      </div>

      <p className="support-item__text">{request.description}</p>

      <div className="support-item__meta">
        {mode && (
          <span>
            <ModeIcon size={14} aria-hidden="true" />
            {mode.label}
          </span>
        )}
        {request.appointmentSlot && (
          <span>
            <CalendarClock size={14} aria-hidden="true" />
            {formatAppointmentSlot(request.appointmentSlot, request.appointmentTimezoneOffset)}
          </span>
        )}
      </div>

      {request.counselorNote && (
        <div className="support-item__note">
          <p className="support-item__note-label">Counselor response</p>
          <p>{request.counselorNote}</p>
        </div>
      )}

      {lastEmail && (
        <p className="support-item__emailed">
          <Mail size={14} aria-hidden="true" />
          <span>
            Emailed to you on <time dateTime={lastEmail.sentAt}>{formatDateTime(lastEmail.sentAt)}</time>
            {lastEmail.redirected && " (test mode)"}
          </span>
        </p>
      )}

      {request.status !== "closed" && request.meetLink && (
        <MeetLinkPanel request={request} viewer="student" />
      )}

      {awaitingMeetLink && (
        <p className="support-item__pending">
          <Clock3 size={14} aria-hidden="true" />
          Waiting for a counselor to accept. Your Google Meet link will appear here.
        </p>
      )}
    </li>
  );
};

const SupportPage = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRequests = useCallback(
    () =>
      axios
        .get("/support/my")
        .then((response) => {
          setRequests(Array.isArray(response.data) ? response.data : []);
          setError("");
        })
        .catch((err) => {
          console.error("Failed to fetch support requests", err);
          setError("Your requests couldn't be loaded. Refresh the page to try again.");
        })
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    if (user) fetchRequests();
  }, [user, fetchRequests]);

  if (!user) {
    return (
      <div className="page">
        <div className="alert alert-warning">Please log in to contact a counselor.</div>
      </div>
    );
  }

  return (
    <div className="page support">
      <PageHeader
        eyebrow="Support"
        title="Talk to a counselor"
        subtitle="Send a request to the campus counseling team and choose how you'd like them to reach you."
      />

      <div className="support__layout">
        <section className="card" aria-labelledby="new-request-title">
          <div className="card-header">
            <h2 className="card-title" id="new-request-title">
              New request
            </h2>
          </div>
          <SupportRequestForm onRequestSubmit={fetchRequests} />
        </section>

        <aside className="support__aside">
          <div className="card support-urgent">
            <p className="support-urgent__title">
              <AlertTriangle size={16} aria-hidden="true" />
              Need help right now?
            </p>
            <p>
              Requests aren't monitored around the clock. If you're in immediate danger or thinking
              about harming yourself, call now:
            </p>
            {/* Numbers checked against mha.gov.in (112, ERSS) and telemanas.mohfw.gov.in (Tele-MANAS). */}
            <ul className="support-urgent__lines">
              <li>
                <a href="tel:112" className="support-urgent__call" aria-label="Call 112, emergency services">
                  <Phone size={14} aria-hidden="true" />
                  112
                </a>
                <span>Emergency: police, fire and ambulance</span>
              </li>
              <li>
                <a
                  href="tel:14416"
                  className="support-urgent__call"
                  aria-label="Call 14416, Tele-MANAS mental health helpline"
                >
                  <Phone size={14} aria-hidden="true" />
                  14416
                </a>
                <span>
                  Tele-MANAS: free, confidential mental health support, 24/7. Also{" "}
                  <a href="tel:18008914416">1-800-891-4416</a>.
                </span>
              </li>
            </ul>
            <p className="support-urgent__note">Outside India, call your local emergency number.</p>
          </div>

          <div className="card">
            <h2 className="card-title">What happens next</h2>
            <ol className="support-steps">
              <li>
                <strong>A counselor reviews your request.</strong>
                <span>Its status changes from Open to In progress.</span>
              </li>
              <li>
                <strong>They get in touch.</strong>
                <span>By email to your account address, at the session time you booked, or on Google Meet for a video call.</span>
              </li>
              <li>
                <strong>Follow along here.</strong>
                <span>Any response from your counselor, and the Google Meet link for an accepted call, appears under Your requests.</span>
              </li>
            </ol>
          </div>
        </aside>
      </div>

      <section className="card" aria-labelledby="my-requests-title">
        <div className="card-header">
          <h2 className="card-title" id="my-requests-title">
            Your requests
          </h2>
          {requests.length > 0 && <span className="badge">{requests.length}</span>}
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="support__loading">
            <span className="spinner" aria-hidden="true" />
            Loading your requests…
          </div>
        ) : requests.length > 0 ? (
          <ul className="support-list">
            {requests.map((request) => (
              <RequestItem key={request._id} request={request} />
            ))}
          </ul>
        ) : (
          !error && (
            <div className="empty-state">
              <span className="empty-state__icon" aria-hidden="true">
                <MessageSquare size={22} />
              </span>
              <p className="empty-state__title">No requests yet</p>
              <p className="empty-state__text">Requests you send will appear here with their status.</p>
            </div>
          )
        )}
      </section>
    </div>
  );
};

export default SupportPage;
