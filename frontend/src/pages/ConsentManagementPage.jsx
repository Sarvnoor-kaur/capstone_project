import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History, Check, Info } from "lucide-react";
import {
  getUserConsents,
  acceptConsent,
  withdrawConsent,
  getConsentHistory,
} from "../services/consentService";
import PageHeader from "../components/ui/PageHeader";
import Modal from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";
import "./AccountPages.css";

const formatDate = (value, withTime = false) =>
  new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });

const ConsentRow = ({ consent, processing, onAccept, onWithdraw }) => {
  const busy = processing === consent.consentType;
  return (
    <li className="consent-row">
      <div className="consent-row__body">
        <div className="consent-row__title">
          <h3>{consent.title}</h3>
          {consent.isAccepted ? (
            <span className="badge badge-success">
              <Check size={12} aria-hidden="true" />
              Accepted
            </span>
          ) : (
            <span className="badge">Not accepted</span>
          )}
        </div>
        <p className="consent-row__text">{consent.description}</p>
        <p className="consent-row__meta">
          {consent.isAccepted && consent.acceptedAt && <span>Accepted {formatDate(consent.acceptedAt)}</span>}
          {!consent.isAccepted && consent.withdrawnAt && (
            <span>Withdrawn {formatDate(consent.withdrawnAt)}</span>
          )}
          {consent.requiredFor?.length > 0 && <span>Needed for {consent.requiredFor.join(", ")}</span>}
          {consent.consentType === "counselor_sharing" && (
            <span>
              Also controls mood sharing in your <Link to="/profile">profile</Link>
            </span>
          )}
          <span>Version {consent.version}</span>
        </p>
      </div>
      <div className="consent-row__action">
        {!consent.isAccepted ? (
          <button
            type="button"
            className={`btn btn-sm ${consent.required ? "btn-primary" : "btn-secondary"}`}
            onClick={() => onAccept(consent)}
            disabled={Boolean(processing)}
          >
            {busy ? "Saving…" : "Accept"}
            <span className="visually-hidden"> {consent.title}</span>
          </button>
        ) : consent.required ? (
          <span className="consent-row__locked">Required</span>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-danger-text"
            onClick={() => onWithdraw(consent)}
            disabled={Boolean(processing)}
          >
            Withdraw
            <span className="visually-hidden"> {consent.title}</span>
          </button>
        )}
      </div>
    </li>
  );
};

const ConsentManagementPage = () => {
  const [consents, setConsents] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [processing, setProcessing] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [pendingWithdraw, setPendingWithdraw] = useState(null);
  const [toastNode, showToast] = useToast();

  const fetchConsents = useCallback(
    () =>
      getUserConsents()
        .then((data) => {
          setConsents(Array.isArray(data) ? data : []);
          setLoadError("");
        })
        .catch(() => setLoadError("Your permissions couldn't be loaded. Refresh the page to try again."))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    fetchConsents();
  }, [fetchConsents]);

  const openHistory = async () => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const data = await getConsentHistory();
      setHistory(Array.isArray(data) ? data : []);
    } catch {
      setHistory([]);
      showToast("Your history couldn't be loaded.", "error");
      setHistoryOpen(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleAccept = async (consent) => {
    if (processing) return;
    setProcessing(consent.consentType);
    try {
      await acceptConsent(consent.consentType);
      await fetchConsents();
      showToast(`${consent.title} accepted`);
    } catch (err) {
      showToast(err.response?.data?.message || "That change couldn't be saved. Please try again.", "error");
    } finally {
      setProcessing(null);
    }
  };

  const confirmWithdraw = async () => {
    const consent = pendingWithdraw;
    if (!consent?.consentId || processing) return;
    setProcessing(consent.consentType);
    try {
      await withdrawConsent(consent.consentId);
      await fetchConsents();
      setPendingWithdraw(null);
      showToast(`${consent.title} withdrawn`);
    } catch (err) {
      setPendingWithdraw(null);
      showToast(err.response?.data?.message || "That change couldn't be saved. Please try again.", "error");
    } finally {
      setProcessing(null);
    }
  };

  const required = consents.filter((c) => c.required);
  const optional = consents.filter((c) => !c.required);
  const titleFor = (type) =>
    consents.find((c) => c.consentType === type)?.title || type.replace(/_/g, " ");

  const renderGroup = (id, title, description, items) =>
    items.length > 0 && (
      <section className="card" aria-labelledby={id}>
        <div className="card-header">
          <div>
            <h2 className="card-title" id={id}>
              {title}
            </h2>
            <p className="card-subtitle">{description}</p>
          </div>
        </div>
        <ul className="consent-list">
          {items.map((consent) => (
            <ConsentRow
              key={consent.consentType}
              consent={consent}
              processing={processing}
              onAccept={handleAccept}
              onWithdraw={setPendingWithdraw}
            />
          ))}
        </ul>
      </section>
    );

  return (
    <div className="page account">
      <PageHeader
        eyebrow="Account"
        title="Consent"
        subtitle="Choose what Mentovya may do with your information. You can withdraw optional permissions at any time."
        actions={
          <button type="button" className="btn btn-secondary" onClick={openHistory}>
            <History size={16} aria-hidden="true" />
            View history
          </button>
        }
      />

      {loading ? (
        <div className="card account__loading">
          <span className="spinner" aria-hidden="true" />
          Loading your permissions…
        </div>
      ) : loadError ? (
        <div className="alert alert-danger" role="alert">
          {loadError}
        </div>
      ) : (
        <>
          {required.some((c) => !c.isAccepted) && (
            <div className="alert alert-info">
              <Info size={16} aria-hidden="true" />
              <span>Please review and accept the required items below.</span>
            </div>
          )}
          {renderGroup(
            "consent-required",
            "Required",
            "Mentovya's terms and privacy policy. Once accepted, these can't be withdrawn.",
            required
          )}
          {renderGroup("consent-optional", "Optional", "Turn these on or off whenever you like.", optional)}
        </>
      )}

      <Modal
        open={Boolean(pendingWithdraw)}
        onClose={() => !processing && setPendingWithdraw(null)}
        dismissible={!processing}
        size="sm"
        title={`Withdraw ${pendingWithdraw?.title ?? ""}?`}
        description={
          pendingWithdraw?.requiredFor?.length
            ? `You won't be able to use ${pendingWithdraw.requiredFor.join(", ")} until you accept it again.`
            : "You can accept it again at any time."
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPendingWithdraw(null)}
              disabled={Boolean(processing)}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmWithdraw}
              disabled={Boolean(processing)}
            >
              {processing ? "Withdrawing…" : "Withdraw"}
            </button>
          </>
        }
      />

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        size="lg"
        title="Consent history"
        description="Every time you accepted or withdrew a permission."
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setHistoryOpen(false)}>
            Done
          </button>
        }
      >
        {historyLoading ? (
          <div className="account__loading account__loading--inline">
            <span className="spinner" aria-hidden="true" />
            Loading…
          </div>
        ) : history.length === 0 ? (
          <p className="text-muted">No changes recorded yet.</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Permission</th>
                  <th scope="col">Change</th>
                  <th scope="col">Date</th>
                  <th scope="col">Version</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item._id}>
                    <td>{titleFor(item.consentType)}</td>
                    <td>
                      {item.isAccepted ? (
                        <span className="badge badge-success">Accepted</span>
                      ) : (
                        <span className="badge">Withdrawn</span>
                      )}
                    </td>
                    <td>
                      {item.isAccepted && item.acceptedAt
                        ? formatDate(item.acceptedAt, true)
                        : item.withdrawnAt
                          ? formatDate(item.withdrawnAt, true)
                          : formatDate(item.createdAt, true)}
                    </td>
                    <td>{item.consentVersion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {toastNode}
    </div>
  );
};

export default ConsentManagementPage;
