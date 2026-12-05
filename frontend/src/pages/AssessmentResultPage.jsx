import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Info, CalendarDays } from "lucide-react";
import { getResultById } from "../services/assessmentService";
import PageHeader from "../components/ui/PageHeader";
import SeverityBadge from "../components/assessments/SeverityBadge";
import "./Assessments.css";

const MAX_SCORE = { "PHQ-9": 27, "GAD-7": 21 };

const AssessmentResultPage = () => {
  const { resultId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getResultById(resultId)
      .then((data) => active && setResult(data))
      .catch(() => active && setError("This result could not be loaded."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [resultId]);

  const backLink = (
    <Link to="/assessments" className="btn btn-ghost btn-sm assessments__back">
      <ArrowLeft size={16} aria-hidden="true" />
      Assessments
    </Link>
  );

  if (loading) {
    return (
      <div className="page assessments assessments__narrow">
        <div className="card assessments__loading">
          <span className="spinner" aria-hidden="true" />
          Loading your result…
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="page assessments assessments__narrow">
        {backLink}
        <div className="card empty-state">
          <p className="empty-state__title">{error || "Result not found"}</p>
          <Link to="/assessments" className="btn btn-secondary">
            Back to assessments
          </Link>
        </div>
      </div>
    );
  }

  const assessment = result.attemptId.assessmentId;
  const maxScore = MAX_SCORE[assessment.assessmentType] ?? 27;
  const { interpretation } = result;

  return (
    <div className="page assessments assessments__narrow">
      {backLink}
      <PageHeader eyebrow={`${assessment.assessmentType} result`} title={assessment.name}>
        <div className="assessment-meta">
          <span>
            <CalendarDays size={14} aria-hidden="true" />
            Completed{" "}
            {new Date(result.completedAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </PageHeader>

      <section className="card result-summary" aria-label="Your score">
        <div className="result-score">
          <div className="result-score__value">
            {result.totalScore}
            <span className="result-score__max"> / {maxScore}</span>
          </div>
          <p className="result-score__caption">Total score</p>
        </div>
        <div className="result-summary__text">
          <SeverityBadge severity={interpretation.severity} label={interpretation.label} />
          <div className="score-scale" aria-hidden="true">
            <div className="score-scale__fill" style={{ width: `${(result.totalScore / maxScore) * 100}%` }} />
          </div>
          <div className="score-scale__labels" aria-hidden="true">
            <span>0</span>
            <span>{maxScore}</span>
          </div>
          <p>{interpretation.description}</p>
        </div>
      </section>

      <div className="alert alert-info assessments__notice">
        <Info size={16} aria-hidden="true" />
        <p>
          This is a screening result, <strong>not a medical diagnosis</strong>. It can't determine whether
          you have a mental health condition. If you're concerned, please talk to a qualified mental
          health professional.
        </p>
      </div>

      {interpretation.recommendations?.length > 0 && (
        <section className="card" aria-labelledby="next-steps-title">
          <div className="card-header">
            <h2 className="card-title" id="next-steps-title">
              Suggested next steps
            </h2>
          </div>
          <ol className="next-steps">
            {interpretation.recommendations.map((rec) => (
              <li key={rec}>{rec}</li>
            ))}
          </ol>
        </section>
      )}

      <div className="assessment-actions">
        <Link to="/assessments/history" className="btn btn-secondary">
          View history
        </Link>
        <Link to="/support" className="btn btn-secondary">
          Talk to a counselor
        </Link>
        <Link to="/assessments" className="btn btn-primary">
          Take another assessment
        </Link>
      </div>
    </div>
  );
};

export default AssessmentResultPage;
