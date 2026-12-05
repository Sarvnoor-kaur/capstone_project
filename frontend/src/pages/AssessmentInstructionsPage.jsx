import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock, ListChecks, ShieldCheck } from "lucide-react";
import { getAssessmentById } from "../services/assessmentService";
import PageHeader from "../components/ui/PageHeader";
import "./Assessments.css";

const AssessmentInstructionsPage = () => {
  const { assessmentId } = useParams();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAssessmentById(assessmentId)
      .then((data) => active && setAssessment(data))
      .catch(() => active && setError("This assessment could not be loaded."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [assessmentId]);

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
          Loading…
        </div>
      </div>
    );
  }

  if (error || !assessment) {
    return (
      <div className="page assessments assessments__narrow">
        {backLink}
        <div className="card empty-state">
          <p className="empty-state__title">{error || "Assessment not found"}</p>
          <Link to="/assessments" className="btn btn-secondary">
            Back to assessments
          </Link>
        </div>
      </div>
    );
  }

  const questionCount = assessment.questions?.length || 0;

  return (
    <div className="page assessments assessments__narrow">
      {backLink}
      <PageHeader eyebrow={assessment.assessmentType} title={assessment.name}>
        <div className="assessment-meta">
          <span>
            <ListChecks size={14} aria-hidden="true" />
            {questionCount} questions
          </span>
          <span>
            <Clock size={14} aria-hidden="true" />
            About {Math.max(1, Math.ceil(questionCount / 2))} min
          </span>
        </div>
      </PageHeader>

      <section className="card">
        <div className="assessment-section">
          <h2>About this assessment</h2>
          <p>{assessment.description}</p>
        </div>
        <div className="assessment-section">
          <h2>Instructions</h2>
          <p>{assessment.instructions}</p>
        </div>
        <div className="assessment-section">
          <h2>
            <ShieldCheck size={16} aria-hidden="true" className="assessments__inline-icon" />
            Before you start
          </h2>
          <ul>
            <li>Your responses are confidential and stored securely.</li>
            <li>This is a screening tool, not a diagnostic test, and can't determine whether you have a condition.</li>
            <li>If you're concerned about your wellbeing, speak with a mental health professional.</li>
            <li>Take your time and answer honestly, based on the last two weeks.</li>
          </ul>
        </div>
      </section>

      <div className="assessment-actions">
        <Link to="/assessments" className="btn btn-secondary">
          Cancel
        </Link>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate(`/assessments/${assessmentId}/take`)}
        >
          Start assessment
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default AssessmentInstructionsPage;
