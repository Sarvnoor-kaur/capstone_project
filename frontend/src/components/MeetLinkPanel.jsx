import { Video, ExternalLink } from "lucide-react";
import { formatAppointmentSlot } from "../utils/formatAppointmentSlot";
import "./MeetLinkPanel.css";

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
  const details = [
    request.appointmentSlot &&
      formatAppointmentSlot(request.appointmentSlot, request.appointmentTimezoneOffset),
    "30 minutes",
    counselorName && (viewer === "student" ? `with ${counselorName}` : `accepted by ${counselorName}`),
  ].filter(Boolean);

  return (
    <div className="meet-panel">
      <div className="meet-panel__head">
        <span className="meet-panel__icon" aria-hidden="true">
          <Video size={16} />
        </span>
        <div>
          <p className="meet-panel__title">
            {viewer === "student" ? "Your Google Meet call is confirmed" : "Google Meet call scheduled"}
          </p>
          <p className="meet-panel__details">{details.join(" · ")}</p>
        </div>
      </div>
      <div className="meet-panel__actions">
        <a href={request.meetLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
          Join Google Meet
          <ExternalLink size={14} aria-hidden="true" />
          <span className="visually-hidden">(opens in a new tab)</span>
        </a>
        <span className="meet-panel__url">{request.meetLink.replace(/^https:\/\//, "")}</span>
      </div>
    </div>
  );
};

export default MeetLinkPanel;
