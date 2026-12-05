import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import SeverityBadge from "./SeverityBadge";

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

/** One assessment attempt in a list, linking to its result when there is one. */
const AttemptRow = ({ item }) => {
  const body = (
    <>
      <div className="attempt-row__main">
        <p className="attempt-row__title">
          {item.assessmentName}
          {item.status && item.status !== "completed" && <span className="badge badge-warning">{item.status}</span>}
        </p>
        <p className="attempt-row__meta">
          <span>
            {item.completedAt ? `Completed ${formatDate(item.completedAt)}` : `Started ${formatDate(item.startedAt)}`}
          </span>
          <SeverityBadge severity={item.severity} label={item.label} />
        </p>
      </div>
      {item.score !== null && item.score !== undefined && (
        <div className="attempt-row__score">
          <strong>{item.score}</strong>
          score
        </div>
      )}
      {item.resultId && <ChevronRight size={18} aria-hidden="true" className="text-muted" />}
    </>
  );

  return (
    <li className="attempt-row">
      {item.resultId ? (
        <Link to={`/assessments/results/${item.resultId}`} className="attempt-row__inner is-link">
          {body}
        </Link>
      ) : (
        <div className="attempt-row__inner">{body}</div>
      )}
    </li>
  );
};

export default AttemptRow;
