const SEVERITY_CLASS = {
  none: "badge-success",
  minimal: "badge-success",
  mild: "badge-info",
  moderate: "badge-warning",
  moderately_severe: "badge-danger",
  severe: "badge-danger",
};

/** Screening result label. The text always carries the meaning; colour only reinforces it. */
const SeverityBadge = ({ severity, label }) => {
  if (!label) return null;
  return <span className={`badge ${SEVERITY_CLASS[severity] || ""}`}>{label}</span>;
};

export default SeverityBadge;
