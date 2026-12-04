import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, FileText, Video, Headphones, ArrowUpRight, ChevronRight } from "lucide-react";
import axios from "../../api/axiosClient";
import { MENTOVYA_EDUCATIONAL_RESOURCES } from "../../data/mentalWellnessResources";
import "./WellnessResources.css";

const iconFor = (type = "") => {
  const t = type.toLowerCase();
  if (t.includes("video")) return Video;
  if (t.includes("audio") || t.includes("podcast")) return Headphones;
  if (t.includes("article")) return FileText;
  return BookOpen;
};

const WellnessResources = () => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    const fetchResources = async () => {
      try {
        const response = await axios.get("/resources");
        const apiResources = Array.isArray(response.data) ? response.data : [];
        if (active) {
          setResources(apiResources.length ? apiResources : MENTOVYA_EDUCATIONAL_RESOURCES);
        }
      } catch (error) {
        console.error("Failed to load dashboard resources:", error);
        if (active) {
          setResources(MENTOVYA_EDUCATIONAL_RESOURCES);
          setLoadError("The live resource library is temporarily unavailable.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchResources();
    return () => {
      active = false;
    };
  }, []);

  const displayed = resources.slice(0, 4).map((resource) => {
    const type = resource.type || resource.category || "Resource";
    return { ...resource, type, icon: iconFor(type) };
  });

  return (
    <section className="dash-resources" aria-labelledby="dash-resources-title">
      <div className="section-header">
        <div>
          <h2 className="section-title" id="dash-resources-title">
            Recommended reading
          </h2>
          <p className="section-subtitle">Guides from your counselors and the Mentovya library</p>
        </div>
        <Link to="/resources" className="btn btn-secondary btn-sm">
          Browse library <ChevronRight size={16} />
        </Link>
      </div>

      {loadError && (
        <p className="section-subtitle dash-resources__notice" role="status">
          {loadError} Showing curated guides instead.
        </p>
      )}

      {loading ? (
        <p className="section-subtitle" role="status">
          Loading wellness resources…
        </p>
      ) : (
        <div className="dash-resources__grid">
          {displayed.map((resource) => {
            const Icon = resource.icon;
            return (
              <article key={resource._id || resource.id} className="dash-resource">
                <div className="dash-resource__meta">
                  <span className="badge">
                    <Icon size={12} aria-hidden="true" />
                    {resource.type}
                  </span>
                  {resource.readTime && (
                    <span className="dash-resource__time">{resource.readTime}</span>
                  )}
                </div>
                <h3 className="dash-resource__title">{resource.title}</h3>
                <p className="dash-resource__text">{resource.description}</p>
                {resource.link ? (
                  <a
                    className="dash-resource__link"
                    href={resource.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open resource <ArrowUpRight size={14} />
                  </a>
                ) : (
                  <Link className="dash-resource__link" to="/resources">
                    Read in library <ChevronRight size={14} />
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default WellnessResources;
