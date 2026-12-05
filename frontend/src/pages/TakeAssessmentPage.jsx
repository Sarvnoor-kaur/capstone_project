import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Phone, AlertCircle } from "lucide-react";
import { getAssessmentById, startAssessment, submitAssessment } from "../services/assessmentService";
import Modal from "../components/ui/Modal";
import "./Assessments.css";

const TakeAssessmentPage = () => {
  const { assessmentId } = useParams();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const initializeAssessment = async () => {
      try {
        setLoading(true);
        const assessmentData = await getAssessmentById(assessmentId);
        if (!active) return;
        setAssessment(assessmentData);
        const attemptData = await startAssessment(assessmentId);
        if (active) setAttemptId(attemptData.attemptId);
      } catch {
        if (active) setError("The assessment could not be started. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };
    initializeAssessment();
    return () => {
      active = false;
    };
  }, [assessmentId]);

  const handleSelectAnswer = (questionNumber, value) => {
    setResponses((prev) => ({ ...prev, [questionNumber]: value }));
    if (error) setError("");

    // PHQ-9 question 9 asks about thoughts of self-harm.
    if (assessment.assessmentType === "PHQ-9" && questionNumber === 9 && value > 0) {
      setShowSafetyModal(true);
    }
  };

  const handleSubmitRequest = () => {
    const unanswered = assessment.questions.filter(
      (q) => q.required && responses[q.questionNumber] === undefined
    );
    if (unanswered.length > 0) {
      setError(`Please answer every question. ${unanswered.length} remaining.`);
      return;
    }
    setConfirmOpen(true);
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setError("");
      const formattedResponses = Object.entries(responses).map(([questionNumber, value]) => ({
        questionNumber: parseInt(questionNumber, 10),
        value,
      }));
      const result = await submitAssessment(attemptId, formattedResponses);
      navigate(`/assessments/results/${result.resultId}`);
    } catch (err) {
      setConfirmOpen(false);
      setError(err.response?.data?.message || "Your answers could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page assessments assessments__narrow">
        <div className="card assessments__loading">
          <span className="spinner" aria-hidden="true" />
          Preparing your assessment…
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="page assessments assessments__narrow">
        <div className="card empty-state">
          <p className="empty-state__title">{error || "Assessment not found"}</p>
          <Link to="/assessments" className="btn btn-secondary">
            Back to assessments
          </Link>
        </div>
      </div>
    );
  }

  const total = assessment.questions.length;
  const currentQuestion = assessment.questions[currentQuestionIndex];
  const answeredCount = Object.keys(responses).length;
  const progress = (answeredCount / total) * 100;
  const isLastQuestion = currentQuestionIndex === total - 1;
  const currentAnswered = responses[currentQuestion.questionNumber] !== undefined;
  // The stored questions are fragments ("Feeling tired…"); the stem is the first
  // sentence of the assessment's own instructions.
  const stem = assessment.instructions?.split("?")[0]?.trim();
  const allAnswered = assessment.questions.every(
    (q) => !q.required || responses[q.questionNumber] !== undefined
  );

  return (
    <div className="page assessments assessments__narrow">
      <Link to="/assessments" className="btn btn-ghost btn-sm assessments__back">
        <ArrowLeft size={16} aria-hidden="true" />
        Exit assessment
      </Link>

      <header className="page-header">
        <div className="page-header__text">
          <p className="page-eyebrow">{assessment.assessmentType}</p>
          <h1 className="page-title">{assessment.name}</h1>
        </div>
      </header>

      <div className="question-progress">
        <div className="question-progress__row">
          <span>
            Question {currentQuestionIndex + 1} of {total}
          </span>
          <span>
            {answeredCount} of {total} answered
          </span>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answeredCount}
        >
          <div className="progress__fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <section className="card question" key={currentQuestionIndex}>
        <fieldset className="question__options">
          <legend>
            {stem && <span className="question__stem">{stem}?</span>}
            <span className="question__text">{currentQuestion.questionText}</span>
          </legend>
          {currentQuestion.options.map((option) => (
            <label key={option.value} className="answer-option">
              <input
                type="radio"
                name={`question-${currentQuestion.questionNumber}`}
                value={option.value}
                checked={responses[currentQuestion.questionNumber] === option.value}
                onChange={() => handleSelectAnswer(currentQuestion.questionNumber, option.value)}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
      </section>

      <div className="question-nav">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setCurrentQuestionIndex((i) => Math.max(0, i - 1))}
          disabled={currentQuestionIndex === 0}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Previous
        </button>

        {!isLastQuestion ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setCurrentQuestionIndex((i) => Math.min(total - 1, i + 1))}
            disabled={!currentAnswered}
          >
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmitRequest}
            disabled={!allAnswered || submitting}
          >
            <Check size={16} aria-hidden="true" />
            Submit answers
          </button>
        )}
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        dismissible={!submitting}
        size="sm"
        title="Submit your answers?"
        description="You won't be able to change them after you submit."
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
            >
              Review answers
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit"}
            </button>
          </>
        }
      />

      <Modal
        open={showSafetyModal}
        onClose={() => setShowSafetyModal(false)}
        title="We're here to support you"
        description="Your wellbeing matters. If you're having thoughts of self-harm, please reach out for support now."
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setShowSafetyModal(false)}>
            Continue assessment
          </button>
        }
      >
        <p className="form-label">Crisis resources in India</p>
        <ul className="crisis-lines">
          <li>
            <Phone size={14} aria-hidden="true" />
            <span>
              <strong>Vandrevala Foundation:</strong> <a href="tel:18602662345">1860-2662-345</a> (24/7)
            </span>
          </li>
          <li>
            <Phone size={14} aria-hidden="true" />
            <span>
              <strong>AASRA:</strong> <a href="tel:912227546669">91-22-27546669</a> (24/7)
            </span>
          </li>
          <li>
            <Phone size={14} aria-hidden="true" />
            <span>
              <strong>iCall:</strong> <a href="tel:02225521111">022-25521111</a> (Mon–Sat, 8 AM – 10 PM)
            </span>
          </li>
        </ul>
        <p className="form-label">You can also</p>
        <ul className="assessments__list">
          <li>Contact your campus counseling center</li>
          <li>Speak with a trusted friend, family member, or counselor</li>
          <li>Visit the nearest hospital emergency department</li>
        </ul>
      </Modal>
    </div>
  );
};

export default TakeAssessmentPage;
