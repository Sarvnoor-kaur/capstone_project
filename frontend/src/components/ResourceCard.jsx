import { ArrowUpRight, BookOpen, Clock } from "lucide-react";

const formatTag = (tag) => tag.replace(/[-_]+/g, " ");

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/**
 * One resource in the library grid. A resource either links out (counselor-added
 * links) or carries a full guide (the built-in library), which `onOpen` shows.
 */
const ResourceCard = ({ resource, onOpen }) => {
  const hasGuide = Boolean(resource.introduction);
  const tags = (resource.tags || []).filter(Boolean).slice(0, 4);
  const source = resource.createdBy?.name ? `Added by ${resource.createdBy.name}` : "Mentovya library";
  const date = resource.createdAt ? formatDate(resource.createdAt) : null;

  return (
    <article className="card resource-item">
      <div className="resource-item__meta">
        <span className="badge badge-primary">{resource.category}</span>
        {resource.readTime && (
          <span className="resource-item__time">
            <Clock size={12} aria-hidden="true" />
            {resource.readTime}
          </span>
        )}
      </div>

      <h3 className="resource-item__title">{resource.title}</h3>
      {resource.description && <p className="resource-item__text">{resource.description}</p>}

      {tags.length > 0 && (
        <ul className="resource-item__tags" aria-label="Topics">
          {tags.map((tag) => (
            <li key={tag}>{formatTag(tag)}</li>
          ))}
        </ul>
      )}

      <div className="resource-item__footer">
        <p className="resource-item__source">
          <span>{source}</span>
          {date && <time dateTime={resource.createdAt}>{date}</time>}
        </p>
        {resource.link ? (
          <a href={resource.link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
            Open
            <span className="visually-hidden"> {resource.title} (opens in a new tab)</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        ) : (
          hasGuide && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpen?.(resource)}>
              <BookOpen size={14} aria-hidden="true" />
              Read guide
              <span className="visually-hidden">: {resource.title}</span>
            </button>
          )
        )}
      </div>
    </article>
  );
};

export default ResourceCard;
