import { FiVideo } from "react-icons/fi";
import { formatAppointmentSlot } from "../utils/formatAppointmentSlot";

/**
 * Google Meet details for an accepted call request, shown to both the student
 * and the counselor. `viewer` is "student" or "counselor".
 */
const MeetLinkPanel = ({ request, viewer = "student" }) => {
  // The link comes from Google through our API; only ever render an https URL.
  if (!/^https:\/\//.test(request.meetLink || "")) {
    return null;
  }

  const counselorName = request.acceptedBy?.name;
  const who =
    viewer === "student"
      ? counselorName
        ? ` with ${counselorName}`
        : ""
      : counselorName
      ? ` · accepted by ${counselorName}`
      : "";

  return (
    <div
      className="support-request-response"
      style={{ marginTop: "1rem", borderLeftColor: "var(--info)" }}
    >
      <strong>
        <FiVideo style={{ marginRight: "0.375rem", verticalAlign: "-2px" }} />
        {viewer === "student"
          ? "Your Google Meet call is confirmed"
          : "Google Meet call scheduled"}
      </strong>
      <p style={{ margin: 0, color: "var(--text-secondary)" }}>
        {request.appointmentSlot &&
          `${formatAppointmentSlot(
            request.appointmentSlot,
            request.appointmentTimezoneOffset
          )} · 30 minutes`}
        {who}
      </p>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginTop: "0.75rem",
        }}
      >
        <a
          href={request.meetLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn"
          style={{
            fontSize: "0.875rem",
            background: "var(--primary-600)",
            color: "#fff",
          }}
        >
          <FiVideo /> Join Google Meet
        </a>
        <span
          style={{
            fontSize: "0.8125rem",
            color: "var(--text-tertiary)",
            wordBreak: "break-all",
          }}
        >
          {request.meetLink.replace(/^https:\/\//, "")}
        </span>
      </div>
    </div>
  );
};

export default MeetLinkPanel;
