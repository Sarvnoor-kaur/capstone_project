import { useState, useEffect, useMemo, useCallback } from "react";
import {
  BookOpen,
  PenLine,
  Search,
  CalendarDays,
  Clock,
  Lock,
  Trash2,
  Pencil,
  X,
  ArrowLeft,
  Leaf,
  Sun,
  Heart,
  CloudRain,
  Zap,
  Wind,
  Cloud,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import axios from "../api/axiosClient";
import PageHeader from "../components/ui/PageHeader";
import StatTile from "../components/ui/StatTile";
import Modal from "../components/ui/Modal";
import "./JournalPage.css";

// Values must match the JournalEntry mood enum on the server.
const MOOD_OPTIONS = [
  { value: "Calm", icon: Leaf },
  { value: "Happy", icon: Sun },
  { value: "Grateful", icon: Heart },
  { value: "Sad", icon: CloudRain },
  { value: "Anxious", icon: Zap },
  { value: "Stressed", icon: Wind },
  { value: "Neutral", icon: Cloud },
];

const PRESET_TAGS = ["Personal", "Studies", "Relationships", "Self-care", "Goals", "Gratitude"];
const MAX_TAGS = 6;

const WRITING_PROMPTS = [
  "What made you smile or feel at peace today?",
  "What is one challenge you faced today, and how did you handle it?",
  "Write three small things you are grateful for right now.",
  "What is a thought or worry you would like to let go of?",
  "How did your body and mind feel throughout the day?",
];

const EMPTY_STATS = { total: 0, thisMonth: 0, latestDate: null };

const getMoodOption = (value) => MOOD_OPTIONS.find((m) => m.value === value) || MOOD_OPTIONS[0];

const countWords = (text) =>
  typeof text === "string" && text.trim() ? text.trim().split(/\s+/).length : 0;

const formatDate = (dateStr, long = false) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(
    "en-US",
    long
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }
      : { month: "short", day: "numeric", year: "numeric" }
  );
};

const MoodBadge = ({ mood }) => {
  const option = getMoodOption(mood);
  const Icon = option.icon;
  return (
    <span className="badge journal-mood">
      <Icon size={12} aria-hidden="true" />
      {option.value}
    </span>
  );
};

const JournalPage = () => {
  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMoodFilter, setSelectedMoodFilter] = useState("All");
  const [selectedTagFilter, setSelectedTagFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("latest");

  // "list" | "write"
  const [viewMode, setViewMode] = useState("list");
  const [editingEntry, setEditingEntry] = useState(null);

  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formMood, setFormMood] = useState("Calm");
  const [formTags, setFormTags] = useState([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const [readingEntry, setReadingEntry] = useState(null);
  const [entryToDelete, setEntryToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchJournalData = useCallback(
    () =>
      Promise.allSettled([axios.get("/journal"), axios.get("/journal/stats")]).then(
        ([entriesRes, statsRes]) => {
          const entriesOk = entriesRes.status === "fulfilled" && Array.isArray(entriesRes.value?.data);
          setEntries(entriesOk ? entriesRes.value.data : []);
          setLoadError(!entriesOk);
          setStats(
            statsRes.status === "fulfilled" && statsRes.value?.data ? statsRes.value.data : EMPTY_STATS
          );
          setLoading(false);
        }
      ),
    []
  );

  useEffect(() => {
    fetchJournalData();
  }, [fetchJournalData]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtersActive =
    searchQuery.trim() !== "" || selectedMoodFilter !== "All" || selectedTagFilter !== "All";

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return entries
      .filter((entry) => {
        if (!entry) return false;
        const title = typeof entry.title === "string" ? entry.title : "";
        const content = typeof entry.content === "string" ? entry.content : "";
        const tags = Array.isArray(entry.tags) ? entry.tags : [];
        const matchesSearch =
          !query || title.toLowerCase().includes(query) || content.toLowerCase().includes(query);
        const matchesMood = selectedMoodFilter === "All" || entry.mood === selectedMoodFilter;
        const matchesTag = selectedTagFilter === "All" || tags.includes(selectedTagFilter);
        return matchesSearch && matchesMood && matchesTag;
      })
      .sort((a, b) => {
        if (sortOrder === "oldest") return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
        if (sortOrder === "title") return (a.title || "").localeCompare(b.title || "");
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [entries, searchQuery, selectedMoodFilter, selectedTagFilter, sortOrder]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedMoodFilter("All");
    setSelectedTagFilter("All");
  };

  const openWriter = (entry = null) => {
    setEditingEntry(entry);
    setFormTitle(entry?.title || "");
    setFormContent(entry?.content || "");
    setFormMood(entry?.mood || "Calm");
    setFormTags(entry ? (Array.isArray(entry.tags) ? entry.tags : []) : ["Personal"]);
    setCustomTagInput("");
    setFormError("");
    setReadingEntry(null);
    setViewMode("write");
    window.scrollTo({ top: 0 });
  };

  const toggleTag = (tag) => {
    setFormTags((current) => {
      if (current.includes(tag)) return current.filter((t) => t !== tag);
      if (current.length >= MAX_TAGS) return current;
      return [...current, tag];
    });
  };

  const addCustomTag = () => {
    const trimmed = customTagInput.trim().replace(/^#/, "");
    if (trimmed && !formTags.includes(trimmed) && formTags.length < MAX_TAGS) {
      setFormTags([...formTags, trimmed]);
      setCustomTagInput("");
    }
  };

  const insertPrompt = (prompt) => {
    setFormContent((prev) => (prev ? `${prev}\n\n${prompt}\n` : `${prompt}\n`));
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError("Add a title for your entry.");
      return;
    }
    if (!formContent.trim()) {
      setFormError("Your entry is empty. Write something before saving.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    const payload = {
      title: formTitle.trim(),
      content: formContent.trim(),
      mood: formMood,
      tags: formTags,
    };

    try {
      if (editingEntry) {
        const res = await axios.put(`/journal/${editingEntry._id}`, payload);
        if (res?.data) {
          setEntries((prev) => prev.map((item) => (item._id === editingEntry._id ? res.data : item)));
        }
        setToast({ tone: "success", text: "Entry updated." });
      } else {
        const res = await axios.post("/journal", payload);
        if (res?.data) {
          setEntries((prev) => [res.data, ...prev]);
          setStats((prev) => ({
            ...prev,
            total: (prev?.total || 0) + 1,
            thisMonth: (prev?.thisMonth || 0) + 1,
            latestDate: res.data.createdAt,
          }));
        }
        setToast({ tone: "success", text: "Entry saved." });
      }
      setViewMode("list");
    } catch (err) {
      console.error("Save error:", err);
      setFormError(
        err.response?.status === 404
          ? "The journal service is unavailable right now. Please try again later."
          : err.response?.data?.message || "Your entry could not be saved. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!entryToDelete) return;
    setIsDeleting(true);
    try {
      await axios.delete(`/journal/${entryToDelete._id}`);
      setEntries((prev) => prev.filter((item) => item._id !== entryToDelete._id));
      setStats((prev) => ({ ...prev, total: Math.max(0, (prev?.total || 0) - 1) }));
      if (readingEntry?._id === entryToDelete._id) setReadingEntry(null);
      setEntryToDelete(null);
      setToast({ tone: "success", text: "Entry deleted." });
    } catch (err) {
      console.error("Delete error:", err);
      setToast({ tone: "error", text: "The entry could not be deleted. Please try again." });
    } finally {
      setIsDeleting(false);
    }
  };

  const wordCount = useMemo(() => countWords(formContent), [formContent]);

  const toastNode = toast && (
    <div className={`toast ${toast.tone === "error" ? "toast--error" : ""}`} role="status">
      {toast.tone === "error" ? (
        <AlertCircle size={16} aria-hidden="true" />
      ) : (
        <CheckCircle2 size={16} aria-hidden="true" />
      )}
      {toast.text}
    </div>
  );

  /* ---------------------------------------------------------------- Writer */
  if (viewMode === "write") {
    return (
      <div className="page journal">
        <div>
          <button type="button" className="btn btn-ghost btn-sm journal__back" onClick={() => setViewMode("list")}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to journal
          </button>
        </div>

        <PageHeader
          title={editingEntry ? "Edit entry" : "New entry"}
          subtitle={
            <span className="journal__private">
              <Lock size={14} aria-hidden="true" />
              Private to your account. Counselors can't see your journal.
            </span>
          }
          actions={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewMode("list")}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button type="submit" form="journal-form" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : editingEntry ? "Save changes" : "Save entry"}
              </button>
            </>
          }
        />

        <form id="journal-form" className="journal-writer" onSubmit={handleSaveEntry} noValidate>
          <div className="card journal-writer__main">
            {formError && (
              <div className="alert alert-danger" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="journal-title" className="form-label">
                Title
              </label>
              <input
                id="journal-title"
                type="text"
                className="form-input journal-writer__title"
                placeholder="Give this entry a title"
                value={formTitle}
                onChange={(e) => {
                  setFormTitle(e.target.value);
                  if (formError) setFormError("");
                }}
                maxLength={150}
                autoFocus
              />
            </div>

            <div className="form-group journal-writer__body">
              <label htmlFor="journal-content" className="form-label">
                Entry
              </label>
              <textarea
                id="journal-content"
                className="form-textarea journal-writer__textarea"
                placeholder="Write freely. There is no right or wrong way to do this."
                value={formContent}
                onChange={(e) => {
                  setFormContent(e.target.value);
                  if (formError) setFormError("");
                }}
                rows={16}
              />
              <p className="form-hint journal-writer__count">
                {wordCount} {wordCount === 1 ? "word" : "words"} · {formContent.length} characters
              </p>
            </div>
          </div>

          <aside className="journal-writer__side">
            <section className="card">
              <fieldset className="journal-fieldset">
                <legend className="form-label">Mood</legend>
                <div className="chip-group">
                  {MOOD_OPTIONS.map((option) => {
                    const { value } = option;
                    const Icon = option.icon;
                    return (
                    <button
                      key={value}
                      type="button"
                      className="chip"
                      aria-pressed={formMood === value}
                      onClick={() => setFormMood(value)}
                    >
                      <Icon size={14} aria-hidden="true" />
                      {value}
                    </button>
                    );
                  })}
                </div>
              </fieldset>
            </section>

            <section className="card">
              <fieldset className="journal-fieldset">
                <legend className="form-label">
                  Tags <span className="journal__muted">({formTags.length}/{MAX_TAGS})</span>
                </legend>
                <div className="chip-group">
                  {PRESET_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="chip"
                      aria-pressed={formTags.includes(tag)}
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                  {formTags
                    .filter((t) => !PRESET_TAGS.includes(t))
                    .map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="chip"
                        aria-pressed="true"
                        onClick={() => toggleTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                      >
                        {tag}
                        <X size={12} aria-hidden="true" />
                      </button>
                    ))}
                </div>
                <div className="journal-writer__tag-input">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Add your own tag"
                    aria-label="Custom tag"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomTag();
                      }
                    }}
                    maxLength={25}
                    disabled={formTags.length >= MAX_TAGS}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={addCustomTag}
                    disabled={!customTagInput.trim() || formTags.length >= MAX_TAGS}
                  >
                    Add
                  </button>
                </div>
              </fieldset>
            </section>

            <section className="card">
              <h2 className="form-label">Need a starting point?</h2>
              <ul className="journal-prompts">
                {WRITING_PROMPTS.map((prompt) => (
                  <li key={prompt}>
                    <button type="button" className="journal-prompts__item" onClick={() => insertPrompt(prompt)}>
                      {prompt}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </form>
        {toastNode}
      </div>
    );
  }

  /* ------------------------------------------------------------------ List */
  return (
    <div className="page journal">
      <PageHeader
        eyebrow="Wellbeing"
        title="Journal"
        subtitle={
          <span className="journal__private">
            <Lock size={14} aria-hidden="true" />
            Private to your account. Counselors can't see your journal.
          </span>
        }
        actions={
          <button type="button" className="btn btn-primary" onClick={() => openWriter()}>
            <PenLine size={16} aria-hidden="true" />
            New entry
          </button>
        }
      />

      <div className="stat-grid">
        <StatTile label="Total entries" icon={BookOpen} value={loading ? "…" : stats.total} meta="All time" />
        <StatTile
          label="This month"
          icon={CalendarDays}
          value={loading ? "…" : stats.thisMonth}
          meta={new Date().toLocaleString("en-US", { month: "long", year: "numeric" })}
        />
        <StatTile
          label="Last entry"
          icon={Clock}
          value={loading ? "…" : stats.latestDate ? formatDate(stats.latestDate) : "—"}
          meta={stats.latestDate ? "Most recent reflection" : "No entries yet"}
        />
      </div>

      <section className="card journal-toolbar" aria-label="Search and filter entries">
        <div className="journal-toolbar__search">
          <Search size={16} className="journal-toolbar__search-icon" aria-hidden="true" />
          <input
            type="search"
            className="form-input"
            placeholder="Search titles and entries"
            aria-label="Search entries"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <select
          className="form-select"
          aria-label="Filter by mood"
          value={selectedMoodFilter}
          onChange={(e) => setSelectedMoodFilter(e.target.value)}
        >
          <option value="All">All moods</option>
          {MOOD_OPTIONS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.value}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          aria-label="Filter by tag"
          value={selectedTagFilter}
          onChange={(e) => setSelectedTagFilter(e.target.value)}
        >
          <option value="All">All tags</option>
          {PRESET_TAGS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          aria-label="Sort entries"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="latest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
        </select>
      </section>

      {loading ? (
        <div className="card journal__loading">
          <span className="spinner" aria-hidden="true" />
          Loading your entries…
        </div>
      ) : loadError ? (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>Your journal could not be loaded. Refresh the page to try again.</span>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <BookOpen size={22} />
          </span>
          <p className="empty-state__title">{filtersActive ? "No matching entries" : "No entries yet"}</p>
          <p className="empty-state__text">
            {filtersActive
              ? "Try a different search or clear the filters."
              : "Writing things down can help you untangle stress and notice what matters. Start whenever you're ready."}
          </p>
          {filtersActive ? (
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => openWriter()}>
              <PenLine size={16} aria-hidden="true" />
              Write your first entry
            </button>
          )}
        </div>
      ) : (
        <ul className="journal-grid">
          {filteredEntries.map((entry) => {
            const content = typeof entry.content === "string" ? entry.content : "";
            const words = countWords(content);
            return (
              <li key={entry._id} className="card card--interactive journal-card">
                <div className="journal-card__meta">
                  <MoodBadge mood={entry.mood} />
                  <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
                </div>
                <h3 className="journal-card__title">
                  <button type="button" className="journal-card__open" onClick={() => setReadingEntry(entry)}>
                    {entry.title || "Untitled entry"}
                  </button>
                </h3>
                <p className="journal-card__preview">{content}</p>
                {Array.isArray(entry.tags) && entry.tags.length > 0 && (
                  <ul className="journal-tags" aria-label="Tags">
                    {entry.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                )}
                <div className="journal-card__footer">
                  <span>
                    {words} {words === 1 ? "word" : "words"}
                  </span>
                  <div className="journal-card__actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => openWriter(entry)}
                      aria-label={`Edit ${entry.title || "entry"}`}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon journal-card__delete"
                      onClick={() => setEntryToDelete(entry)}
                      aria-label={`Delete ${entry.title || "entry"}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={Boolean(readingEntry)}
        onClose={() => setReadingEntry(null)}
        size="lg"
        title={readingEntry?.title || "Untitled entry"}
        description={readingEntry ? formatDate(readingEntry.createdAt, true) : undefined}
        footer={
          readingEntry && (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-danger-text modal__footer-start"
                onClick={() => {
                  setEntryToDelete(readingEntry);
                  setReadingEntry(null);
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
                Delete
              </button>
              <button type="button" className="btn btn-primary" onClick={() => openWriter(readingEntry)}>
                <Pencil size={16} aria-hidden="true" />
                Edit
              </button>
            </>
          )
        }
      >
        {readingEntry && (
          <>
            <div className="journal-reader__meta">
              <MoodBadge mood={readingEntry.mood} />
              {Array.isArray(readingEntry.tags) && readingEntry.tags.length > 0 && (
                <ul className="journal-tags" aria-label="Tags">
                  {readingEntry.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="journal-reader__content">{readingEntry.content}</div>
          </>
        )}
      </Modal>

      <Modal
        open={Boolean(entryToDelete)}
        onClose={() => !isDeleting && setEntryToDelete(null)}
        dismissible={!isDeleting}
        size="sm"
        title="Delete this entry?"
        description={`"${entryToDelete?.title || "This entry"}" will be permanently deleted. This can't be undone.`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEntryToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete} disabled={isDeleting}>
              {isDeleting ? "Deleting…" : "Delete entry"}
            </button>
          </>
        }
      />

      {toastNode}
    </div>
  );
};

export default JournalPage;
