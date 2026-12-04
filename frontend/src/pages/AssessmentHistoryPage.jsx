import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { getAssessmentHistory } from "../services/assessmentService";
import PageHeader from "../components/ui/PageHeader";
import AttemptRow from "../components/assessments/AttemptRow";
import "./Assessments.css";

const FILTERS = [
  { id: null, label: "All" },
  { id: "PHQ-9", label: "PHQ-9" },
  { id: "GAD-7", label: "GAD-7" },
];

const AssessmentHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;
    getAssessmentHistory(filter, currentPage, 10)
      .then((data) => {
        if (!active) return;
        setHistory(data.history);
        setPagination(data.pagination);
        setError("");
      })
      .catch(() => active && setError("Your history could not be loaded. Refresh the page to try again."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [filter, currentPage]);

  // Loading is set here, in the event, rather than in the effect.
  const goTo = (nextFilter, nextPage) => {
    if (nextFilter === filter && nextPage === currentPage) return;
    setLoading(true);
    setFilter(nextFilter);
    setCurrentPage(nextPage);
  };

  const changeFilter = (next) => goTo(next, 1);

  return (
    <div className="page assessments">
      <Link to="/assessments" className="btn btn-ghost btn-sm assessments__back">
        <ArrowLeft size={16} aria-hidden="true" />
        Assessments
      </Link>

      <PageHeader
        title="Assessment history"
        subtitle="Every assessment you've started or completed."
        actions={
          <div className="segmented" role="group" aria-label="Filter by assessment">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                type="button"
                className={filter === f.id ? "active" : ""}
                aria-pressed={filter === f.id}
                onClick={() => changeFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      />

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loading && history.length === 0 ? (
        <div className="card assessments__loading">
          <span className="spinner" aria-hidden="true" />
          Loading your history…
        </div>
      ) : history.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <ClipboardList size={22} />
          </span>
          <p className="empty-state__title">No results yet</p>
          <p className="empty-state__text">
            {filter
              ? `You haven't taken the ${filter} yet.`
              : "Assessments you complete will appear here."}
          </p>
          <Link to="/assessments" className="btn btn-primary">
            Take an assessment
          </Link>
        </div>
      ) : (
        <section className="card" aria-label="Assessment attempts" aria-busy={loading}>
          <ul className="attempt-list">
            {history.map((item) => (
              <AttemptRow key={item.attemptId} item={item} />
            ))}
          </ul>
        </section>
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className="pagination" aria-label="Pages">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => goTo(filter, Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span>
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => goTo(filter, Math.min(pagination.totalPages, currentPage + 1))}
            disabled={currentPage === pagination.totalPages}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
};

export default AssessmentHistoryPage;
