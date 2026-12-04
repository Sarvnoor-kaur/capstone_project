import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, BookOpen, Info } from "lucide-react";
import axios from "../api/axiosClient";
import PageHeader from "../components/ui/PageHeader";
import Modal from "../components/ui/Modal";
import ResourceCard from "../components/ResourceCard";
import { MENTOVYA_EDUCATIONAL_RESOURCES } from "../data/mentalWellnessResources";
import "./ResourcesPage.css";

const matches = (resource, term) => {
  if (!term) return true;
  const q = term.toLowerCase();
  return (
    resource.title?.toLowerCase().includes(q) ||
    resource.description?.toLowerCase().includes(q) ||
    resource.category?.toLowerCase().includes(q) ||
    resource.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
};

const GuideList = ({ items, ordered = false }) => {
  if (!items?.length) return null;
  const List = ordered ? "ol" : "ul";
  return (
    <List className="resource-guide__list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </List>
  );
};

/** Full text of a built-in guide, shown in a modal. */
const ResourceGuide = ({ resource }) => (
  <div className="resource-guide">
    {resource.introduction && <p>{resource.introduction}</p>}

    {resource.whyItMatters && (
      <section>
        <h3>Why it matters</h3>
        <p>{resource.whyItMatters}</p>
      </section>
    )}

    {resource.commonSigns?.length > 0 && (
      <section>
        <h3>Common signs</h3>
        <GuideList items={resource.commonSigns} />
      </section>
    )}

    {resource.copingStrategies?.length > 0 && (
      <section>
        <h3>What helps</h3>
        <GuideList items={resource.copingStrategies} />
      </section>
    )}

    {resource.stepByStepActivities?.length > 0 && (
      <section>
        <h3>Try this</h3>
        {resource.stepByStepActivities.map((activity) => (
          <div key={activity.title} className="resource-guide__activity">
            <h4>{activity.title}</h4>
            <GuideList items={activity.steps} ordered />
          </div>
        ))}
      </section>
    )}

    {resource.dailyHabits?.length > 0 && (
      <section>
        <h3>Daily habits</h3>
        <GuideList items={resource.dailyHabits} />
      </section>
    )}

    {resource.keyTakeaways?.length > 0 && (
      <section>
        <h3>Key takeaways</h3>
        <GuideList items={resource.keyTakeaways} />
      </section>
    )}

    {resource.whenToSeekSupport && (
      <section className="resource-guide__support">
        <h3>When to seek support</h3>
        <p>{resource.whenToSeekSupport}</p>
      </section>
    )}

    {resource.references?.length > 0 && (
      <section className="resource-guide__references">
        <h3>References</h3>
        <GuideList items={resource.references} ordered />
      </section>
    )}
  </div>
);

const ResourcesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resources, setResources] = useState([]);
  const [usingFallback, setUsingFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [openResource, setOpenResource] = useState(null);
  const searchTerm = searchParams.get("search") || "";

  useEffect(() => {
    let active = true;
    axios
      .get("/resources")
      .then((response) => {
        if (!active) return;
        const data = Array.isArray(response.data) ? response.data : [];
        setResources(data.length ? data : MENTOVYA_EDUCATIONAL_RESOURCES);
      })
      .catch((err) => {
        console.error("Failed to fetch resources from API, using curated dataset", err);
        if (!active) return;
        setResources(MENTOVYA_EDUCATIONAL_RESOURCES);
        setUsingFallback(true);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => [...new Set(resources.map((r) => r.category).filter(Boolean))].sort(),
    [resources]
  );

  const filtered = useMemo(
    () =>
      resources.filter(
        (r) => matches(r, searchTerm.trim()) && (!selectedCategory || r.category === selectedCategory)
      ),
    [resources, searchTerm, selectedCategory]
  );

  const setSearch = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("search", value);
    else next.delete("search");
    setSearchParams(next, { replace: true });
  };

  const hasFilters = Boolean(searchTerm || selectedCategory);
  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("");
  };

  return (
    <div className="page resources">
      <PageHeader
        eyebrow="Support"
        title="Resources"
        subtitle="Guides and links on stress, sleep, anxiety and more, from your counselors and the Mentovya library."
      />

      <section className="card resources__toolbar" aria-label="Search and filter resources">
        <div className="resources__search">
          <Search size={16} className="resources__search-icon" aria-hidden="true" />
          <input
            type="search"
            className="form-input"
            placeholder="Search by title, topic or tag"
            aria-label="Search resources"
            value={searchTerm}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {categories.length > 1 && (
          <div className="chip-group" role="group" aria-label="Filter by category">
            <button
              type="button"
              className="chip"
              aria-pressed={selectedCategory === ""}
              onClick={() => setSelectedCategory("")}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className="chip"
                aria-pressed={selectedCategory === category}
                onClick={() => setSelectedCategory(selectedCategory === category ? "" : category)}
              >
                {category}
              </button>
            ))}
          </div>
        )}
      </section>

      {usingFallback && (
        <div className="alert alert-info">
          <Info size={16} aria-hidden="true" />
          <span>
            Your counselors' resources couldn't be loaded right now, so you're seeing the built-in
            Mentovya guides.
          </span>
        </div>
      )}

      {loading ? (
        <div className="card resources__loading">
          <span className="spinner" aria-hidden="true" />
          Loading resources…
        </div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <BookOpen size={22} />
          </span>
          <p className="empty-state__title">No resources found</p>
          <p className="empty-state__text">
            {searchTerm
              ? `Nothing matches "${searchTerm}". Try a different word or clear the filters.`
              : "There are no resources in this category yet."}
          </p>
          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="resources__summary">
            <p role="status">
              {hasFilters
                ? `Showing ${filtered.length} of ${resources.length} resources`
                : `${resources.length} ${resources.length === 1 ? "resource" : "resources"}`}
            </p>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
          <ul className="resources__grid">
            {filtered.map((resource) => (
              <li key={resource._id || resource.id}>
                <ResourceCard resource={resource} onOpen={setOpenResource} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal
        open={Boolean(openResource)}
        onClose={() => setOpenResource(null)}
        size="lg"
        title={openResource?.title}
        description={
          openResource && [openResource.category, openResource.readTime].filter(Boolean).join(" · ")
        }
        footer={
          <>
            <Link to="/support" className="btn btn-secondary modal__footer-start">
              Talk to a counselor
            </Link>
            <button type="button" className="btn btn-primary" onClick={() => setOpenResource(null)}>
              Done
            </button>
          </>
        }
      >
        {openResource && <ResourceGuide resource={openResource} />}
      </Modal>
    </div>
  );
};

export default ResourcesPage;
