import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown, Search, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import PageHeader from "../components/ui/PageHeader";
import ThemeToggle from "../components/ui/ThemeToggle";
import { FAQ_SECTIONS, getFaqPlainText } from "../data/faqData";
import "./FaqPage.css";

const FaqPage = ({ isEmbedded = false }) => {
  const auth = useAuth();
  const user = auth?.user ?? null;
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState(() => new Set());
  const triggerRefs = useRef({});

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) {
      return FAQ_SECTIONS;
    }

    return FAQ_SECTIONS.map((section) => {
      const matchingItems = section.items.filter((item) => {
        const questionText = item.question.toLowerCase();
        const answerText = getFaqPlainText(item.segments).toLowerCase();
        return (
          questionText.includes(normalizedQuery) ||
          answerText.includes(normalizedQuery)
        );
      });

      return {
        ...section,
        items: matchingItems,
      };
    }).filter((section) => section.items.length > 0);
  }, [normalizedQuery]);

  const totalMatchingQuestions = useMemo(
    () => filteredSections.reduce((sum, section) => sum + section.items.length, 0),
    [filteredSections]
  );

  const orderedVisibleIds = useMemo(
    () => filteredSections.flatMap((section) => section.items.map((item) => item.id)),
    [filteredSections]
  );

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAccordionKeyDown = (event, itemId) => {
    const currentIndex = orderedVisibleIds.indexOf(itemId);
    if (currentIndex === -1 || orderedVisibleIds.length === 0) return;

    let targetIndex = null;
    if (event.key === "ArrowDown") {
      targetIndex = (currentIndex + 1) % orderedVisibleIds.length;
    } else if (event.key === "ArrowUp") {
      targetIndex =
        (currentIndex - 1 + orderedVisibleIds.length) % orderedVisibleIds.length;
    } else if (event.key === "Home") {
      targetIndex = 0;
    } else if (event.key === "End") {
      targetIndex = orderedVisibleIds.length - 1;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      const targetId = orderedVisibleIds[targetIndex];
      triggerRefs.current[targetId]?.focus();
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  const renderSegments = (segments) =>
    segments.map((segment, index) => {
      if (segment.type === "internalLink") {
        return (
          <Link key={index} to={segment.to} className="faq-inline-link">
            {segment.label}
          </Link>
        );
      }
      if (segment.type === "externalLink") {
        return (
          <a
            key={index}
            href={segment.href}
            target="_blank"
            rel="noopener noreferrer"
            className="faq-inline-link"
          >
            {segment.label}
          </a>
        );
      }
      return <span key={index}>{segment.text}</span>;
    });

  const homePath = user?.role === "counselor" ? "/admin" : "/dashboard";

  const content = (
    <div className={`page faq-page ${isEmbedded ? "" : "faq-page--standalone"}`}>
      {!isEmbedded && (
        <div className="faq-back">
          <Link to="/" className="faq-back__link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      )}

      <PageHeader
        eyebrow="Help"
        title="Frequently Asked Questions"
        subtitle="Find answers about Mentovya, AI support, privacy, assessments, and connecting with a counselor."
      />

      <section className="card faq-search" aria-label="Search frequently asked questions">
        <label htmlFor="faq-search" className="form-label">
          Search questions and answers
        </label>
        <div className="faq-search__wrap">
          <Search className="faq-search__icon" size={16} aria-hidden="true" />
          <input
            id="faq-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by topic, e.g. privacy, consent, PHQ-9, counselor, 112"
            className="form-input faq-search__input"
            aria-describedby="faq-search-status"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="faq-search__clear"
              aria-label="Clear search"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <p id="faq-search-status" className="faq-search__status" aria-live="polite">
          {normalizedQuery
            ? totalMatchingQuestions === 1
              ? "1 matching question found."
              : `${totalMatchingQuestions} matching questions found.`
            : `Showing all ${totalMatchingQuestions} questions across ${FAQ_SECTIONS.length} sections.`}
        </p>
      </section>

      {filteredSections.length > 0 ? (
        <div className="faq-sections">
          {filteredSections.map((section) => (
            <section
              key={section.id}
              className="faq-section"
              aria-labelledby={`faq-section-${section.id}`}
            >
              <div className="section-header faq-section__header">
                <h2 id={`faq-section-${section.id}`} className="section-title">
                  {section.title}
                </h2>
              </div>

              <div className="card card--flush faq-list">
                {section.items.map((item) => {
                  const isOpen = openIds.has(item.id);
                  const triggerId = `faq-trigger-${item.id}`;
                  const panelId = `faq-panel-${item.id}`;

                  return (
                    <div
                      key={item.id}
                      className={`faq-item ${isOpen ? "is-open" : ""}`}
                    >
                      <h3 className="faq-item__heading">
                        <button
                          ref={(el) => {
                            if (el) {
                              triggerRefs.current[item.id] = el;
                            } else {
                              delete triggerRefs.current[item.id];
                            }
                          }}
                          id={triggerId}
                          type="button"
                          className="faq-item__trigger"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleItem(item.id)}
                          onKeyDown={(e) => handleAccordionKeyDown(e, item.id)}
                        >
                          <span className="faq-item__question">{item.question}</span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`faq-item__chevron ${isOpen ? "is-open" : ""}`}
                          />
                        </button>
                      </h3>

                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        hidden={!isOpen}
                        className="faq-item__panel"
                      >
                        <p className="faq-item__answer">
                          {renderSegments(item.segments)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="card empty-state" role="status" aria-live="polite">
          <p className="empty-state__title">No matching questions found</p>
          <p className="empty-state__text">
            No FAQ items matched “{searchQuery.trim()}”. Try another keyword such as
            privacy, consent, assessments, or counselor.
          </p>
          <button
            type="button"
            onClick={handleClearSearch}
            className="btn btn-secondary"
          >
            Show all questions
          </button>
        </div>
      )}

      <aside className="card faq-related" aria-label="Related app pages">
        <div className="faq-related__text">
          <h2 className="faq-related__title">Related pages</h2>
          <p className="faq-related__note">
            {user?.role === "counselor"
              ? "Open your workspace areas directly:"
              : user
                ? "Open these areas directly in your account:"
                : "Sign in with a student account to open these pages:"}
          </p>
        </div>
        <div className="faq-related__actions">
          {user?.role === "counselor" ? (
            <>
              <Link to="/admin" className="btn btn-secondary btn-sm">
                Counselor hub
              </Link>
              <Link to="/resources" className="btn btn-secondary btn-sm">
                Resources
              </Link>
            </>
          ) : (
            <>
              <Link to="/privacy" className="btn btn-secondary btn-sm">
                Privacy
              </Link>
              <Link to="/consent" className="btn btn-secondary btn-sm">
                Consent
              </Link>
              <Link to="/support" className="btn btn-secondary btn-sm">
                Talk to a counselor
              </Link>
            </>
          )}
        </div>
      </aside>
    </div>
  );

  if (isEmbedded) {
    return content;
  }

  return (
    <div className="faq-public">
      <header className="faq-public__nav">
        <div className="faq-public__container faq-public__nav-inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">M</span>
            <span className="brand__name">Mentovya</span>
          </Link>

          <div className="faq-public__nav-actions">
            <ThemeToggle />
            {!user ? (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get started
                </Link>
              </>
            ) : (
              <Link to={homePath} className="btn btn-primary">
                Go to dashboard
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="faq-public__main">
        <div className="faq-public__container">{content}</div>
      </main>

      <footer className="faq-public__footer">
        <div className="faq-public__container faq-public__footer-inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">M</span>
            <span className="brand__name">Mentovya</span>
          </Link>
          <p className="faq-public__footer-note">
            Mentovya is not an emergency service. If you or someone else is in immediate
            danger, contact your local emergency number.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default FaqPage;
