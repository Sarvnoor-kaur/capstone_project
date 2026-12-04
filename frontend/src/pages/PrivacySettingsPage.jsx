import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  Trash2,
  AlertTriangle,
  Activity,
  NotebookPen,
  MessageCircle,
  ClipboardList,
  LifeBuoy,
} from "lucide-react";
import {
  requestDataExport,
  getDataExport,
  requestAccountDeletion,
  getAccountDeletionStatus,
  cancelAccountDeletion,
} from "../services/privacyService";
import PageHeader from "../components/ui/PageHeader";
import Modal from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";
import "./AccountPages.css";

// What happens to each kind of data, as the app actually behaves.
const DATA_USES = [
  {
    icon: Activity,
    title: "Mood check-ins",
    text: (
      <>
        Counselors only see check-ins you mark as shared, and only while mood sharing is on in your{" "}
        <Link to="/profile">profile</Link>.
      </>
    ),
  },
  {
    icon: NotebookPen,
    title: "Journal",
    text: "Private to your account. Counselors can't see your journal.",
  },
  {
    icon: MessageCircle,
    title: "AI companion",
    text: "Messages are sent to an AI service to generate replies. Your chat history is kept in this browser.",
  },
  {
    icon: ClipboardList,
    title: "Assessments",
    text: "Only you can see your assessment results.",
  },
  {
    icon: LifeBuoy,
    title: "Support requests",
    text: "Requests you send are visible to the counseling team so they can follow up.",
  },
];

const POLL_MS = 2500;
const POLL_LIMIT = 24; // about a minute

const downloadJson = (data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mentovya-data-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  window.URL.revokeObjectURL(url);
};

const PrivacySettingsPage = () => {
  const [exporting, setExporting] = useState(false);
  const [deletionStatus, setDeletionStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [toastNode, showToast] = useToast(5000);
  const pollRef = useRef(null);

  useEffect(() => {
    let active = true;
    getAccountDeletionStatus()
      .then((status) => active && setDeletionStatus(status))
      .catch(() => console.error("Failed to check deletion status"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
      clearTimeout(pollRef.current);
    };
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { requestId } = await requestDataExport();
      let attempts = 0;
      const poll = async () => {
        attempts += 1;
        try {
          const data = await getDataExport(requestId);
          // While preparing, the API answers { status: "processing" }; once
          // ready it returns the export itself.
          if (data?.status === "processing") {
            if (attempts >= POLL_LIMIT) throw new Error("timeout");
            pollRef.current = setTimeout(poll, POLL_MS);
            return;
          }
          downloadJson(data);
          showToast("Your data was downloaded");
          setExporting(false);
        } catch {
          showToast("Your data couldn't be exported. Please try again.", "error");
          setExporting(false);
        }
      };
      pollRef.current = setTimeout(poll, POLL_MS);
    } catch (err) {
      showToast(err.response?.data?.message || "Your data couldn't be exported. Please try again.", "error");
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    setProcessing(true);
    try {
      const response = await requestAccountDeletion();
      setDeletionStatus({
        hasPendingRequest: true,
        status: response.status,
        requestId: response.requestId,
        requestedAt: new Date().toISOString(),
      });
      setConfirmDelete(false);
      showToast("Deletion requested");
    } catch (err) {
      setConfirmDelete(false);
      showToast(err.response?.data?.message || "Your request couldn't be sent. Please try again.", "error");
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelDeletion = async () => {
    setProcessing(true);
    try {
      await cancelAccountDeletion();
      setDeletionStatus(null);
      setConfirmCancel(false);
      showToast("Deletion request cancelled");
    } catch (err) {
      setConfirmCancel(false);
      showToast(err.response?.data?.message || "The request couldn't be cancelled. Please try again.", "error");
    } finally {
      setProcessing(false);
    }
  };

  const pending = deletionStatus?.hasPendingRequest;

  return (
    <div className="page account">
      <PageHeader
        eyebrow="Account"
        title="Privacy"
        subtitle="See how your information is used, download a copy of it, or delete your account."
      />

      <section className="card" aria-labelledby="data-use-title">
        <div className="card-header">
          <div>
            <h2 className="card-title" id="data-use-title">
              How your information is used
            </h2>
            <p className="card-subtitle">
              Manage individual permissions on the <Link to="/consent">Consent</Link> page.
            </p>
          </div>
        </div>
        <ul className="data-uses">
          {DATA_USES.map((use) => {
            const { title, text } = use;
            const Icon = use.icon;
            return (
            <li key={title}>
              <span className="data-uses__icon" aria-hidden="true">
                <Icon size={16} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
            );
          })}
        </ul>
      </section>

      <section className="card privacy-action" aria-labelledby="export-title">
        <div>
          <h2 className="card-title" id="export-title">
            Download your data
          </h2>
          <p className="privacy-action__text">
            A JSON file with your profile, mood check-ins, assessment results, support requests and
            consent history.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Preparing…
            </>
          ) : (
            <>
              <Download size={16} aria-hidden="true" />
              Download data
            </>
          )}
        </button>
      </section>

      <section className="card privacy-action privacy-action--danger" aria-labelledby="delete-title">
        <div>
          <h2 className="card-title" id="delete-title">
            Delete account
          </h2>
          {loading ? (
            <p className="privacy-action__text">Checking for a pending request…</p>
          ) : pending ? (
            <p className="privacy-action__text">
              <AlertTriangle size={14} aria-hidden="true" className="privacy-action__warn" />
              Deletion requested
              {deletionStatus.requestedAt && ` on ${new Date(deletionStatus.requestedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
              . Your account will be deleted within 30 days. You can cancel until then.
            </p>
          ) : (
            <p className="privacy-action__text">
              Permanently delete your account and personal data. This takes up to 30 days.
            </p>
          )}
        </div>
        {!loading &&
          (pending ? (
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmCancel(true)}>
              Cancel request
            </button>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={16} aria-hidden="true" />
              Delete account
            </button>
          ))}
      </section>

      <Modal
        open={confirmDelete}
        onClose={() => !processing && setConfirmDelete(false)}
        dismissible={!processing}
        title="Delete your account?"
        description="Your account will be permanently deleted within 30 days. You can cancel the request until then."
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmDelete(false)}
              disabled={processing}
            >
              Keep my account
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={processing}>
              {processing ? "Requesting…" : "Delete account"}
            </button>
          </>
        }
      >
        <div className="delete-summary">
          <div>
            <h3>Deleted</h3>
            <ul>
              <li>Your profile and personal information</li>
              <li>Mood check-ins</li>
              <li>Assessment results</li>
            </ul>
          </div>
          <div>
            <h3>Kept</h3>
            <ul>
              <li>Audit logs and safety records we're required to keep</li>
              <li>Anonymized research data, if you agreed to it</li>
            </ul>
          </div>
        </div>
        <p className="form-hint">Consider downloading your data first.</p>
      </Modal>

      <Modal
        open={confirmCancel}
        onClose={() => !processing && setConfirmCancel(false)}
        dismissible={!processing}
        size="sm"
        title="Cancel deletion request?"
        description="Your account will stay active."
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmCancel(false)}
              disabled={processing}
            >
              Go back
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCancelDeletion} disabled={processing}>
              {processing ? "Cancelling…" : "Cancel request"}
            </button>
          </>
        }
      />

      {toastNode}
    </div>
  );
};

export default PrivacySettingsPage;
