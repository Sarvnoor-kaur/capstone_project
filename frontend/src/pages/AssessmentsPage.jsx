import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardList, Clock, Info, ListChecks } from "lucide-react";
import { getAssessments, getAssessmentHistory } from "../services/assessmentService";
import PageHeader from "../components/ui/PageHeader";
import AttemptRow from "../components/assessments/AttemptRow";
import "./Assessments.css";

const AssessmentsPage = () => {
  const [assessments, setAssessments] = useState([]);
  const [recentHistory, setRecentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [assessmentsData, historyData] = await Promise.all([
          getAssessments(),
          getAssessmentHistory(null, 1, 3),
        ]);
        setAssessments(assessmentsData);
        setRecentHistory(historyData.history);
      } catch {
        setError("Assessments could not be loaded. Refresh the page to try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="page assessments">
      <PageHeader
        eyebrow="Wellbeing"
        title="Assessments"
        subtitle="Short, validated questionnaires that help you check in on anxiety and low mood."
        actions={
          <Link to="/assessments/history" className="btn btn-secondary">
            <ListChecks size={16} aria-hidden="true" />
            History
          </Link>
        }
      />

      <div className="alert alert-info assessments__notice">
        <Info size={16} aria-hidden="true" />
        <div>
          <p>
            These are screening tools, <strong>not a diagnosis</strong>. They can't tell you whether you
            have a mental health condition.
          </p>
          <p>If you're worried about how you've been feeling, talk to a counselor or another qualified professional.</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card assessments__loading">
          <span className="spinner" aria-hidden="true" />
          Loading assessments…
        </div>
      ) : (
        <>
          <section className="section" aria-labelledby="available-title">
            <div className="section-header">
              <h2 className="section-title" id="available-title">
                Available assessments
              </h2>
            </div>
            <div className="assessment-grid">
              {assessments.map((assessment) => (
                <article key={assessment._id} className="card assessment-card">
                  <div className="assessment-card__head">
                    <span className="assessment-card__icon" aria-hidden="true">
                      <ClipboardList size={20} />
                    </span>
                    <div>
                      <h3 className="assessment-card__title">{assessment.name}</h3>
                      <span className="badge">{assessment.assessmentType}</span>
                    </div>
                  </div>
                  <p className="assessment-card__desc">{assessment.description}</p>
                  <div className="assessment-meta">
                    <span>
                      <ListChecks size={14} aria-hidden="true" />
                      {assessment.questionCount} questions
                    </span>
                    <span>
                      <Clock size={14} aria-hidden="true" />
                      About {assessment.estimatedMinutes} min
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    onClick={() => navigate(`/assessments/${assessment._id}/instructions`)}
                  >
                    Start {assessment.assessmentType}
                  </button>
                </article>
              ))}
            </div>
          </section>

          {recentHistory.length > 0 && (
            <section className="card" aria-labelledby="recent-title">
              <div className="card-header">
                <div>
                  <h2 className="card-title" id="recent-title">
                    Recent results
                  </h2>
                  <p className="card-subtitle">Your last three attempts</p>
                </div>
                <Link to="/assessments/history" className="btn btn-ghost btn-sm">
                  View all
                </Link>
              </div>
              <ul className="attempt-list">
                {recentHistory.map((item) => (
                  <AttemptRow key={item.attemptId} item={item} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default AssessmentsPage;
