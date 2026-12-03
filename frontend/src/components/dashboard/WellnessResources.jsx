import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, FileText, Video, Headphones,
  ChevronRight, ArrowUpRight,
} from "lucide-react";
import axios from "../../api/axiosClient";
import { MENTOVYA_EDUCATIONAL_RESOURCES } from "../../data/mentalWellnessResources";
import "./WellnessResources.css";

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=500&q=80",
  "https://images.unsplash.com/photo-1593811167562-9cef47bfc4d7?w=500&q=80",
  "https://images.unsplash.com/photo-1515894203077-d1b3b5355eb6?w=500&q=80",
  "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=500&q=80",
];
const RESOURCE_COLORS = ["#DCD6F7", "#B8E6D5", "#F4CDBB", "#A99BEA"];

const WellnessResources = () => {
  const navigate = useNavigate();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    const fetchResources = async () => {
      try {
        const response = await axios.get("/resources");
        const apiResources = Array.isArray(response.data)
          ? response.data
          : [];
        if (active) {
          setResources(
            apiResources.length
              ? apiResources
              : MENTOVYA_EDUCATIONAL_RESOURCES
          );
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

  const displayedResources = resources.slice(0, 4).map((resource, index) => {
    const type = resource.type || resource.category || "Resource";
    const icon =
      type.toLowerCase().includes("video")
        ? Video
        : type.toLowerCase().includes("audio")
          ? Headphones
          : type.toLowerCase().includes("article")
            ? FileText
            : BookOpen;

    return {
      ...resource,
      icon,
      type,
      readTime: resource.readTime || "Open resource",
      image:
        resource.coverImage ||
        resource.image ||
        FALLBACK_IMAGES[index % FALLBACK_IMAGES.length],
      color:
        resource.accentColor ||
        RESOURCE_COLORS[index % RESOURCE_COLORS.length],
    };
  });

  return (
    <section className="wellness-resources-section">
      <motion.div
        className="resources-header"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h2 className="resources-title">Wellness Resources</h2>
          <p className="resources-subtitle">
            Counselor resources and curated guides for your mental wellness
          </p>
        </div>
        <button
          className="resources-view-all"
          onClick={() => navigate("/resources")}
        >
          <span>Browse Library</span>
          <ChevronRight size={20} />
        </button>
      </motion.div>

      {loadError && (
        <p className="resources-subtitle" role="status">
          {loadError} Showing curated guides instead.
        </p>
      )}

      {loading ? (
        <div className="text-center" role="status">
          Loading wellness resources...
        </div>
      ) : (
        <div className="resources-grid">
        {displayedResources.map((resource, index) => {
          const Icon = resource.icon;
          return (
            <motion.article
              key={resource._id || resource.id}
              className="resource-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              whileHover={{ y: -6 }}
              onClick={() => navigate("/resources")}
            >
              <div className="resource-image-section">
                <img
                  src={resource.image}
                  alt={resource.title}
                  className="resource-image"
                  loading="lazy"
                />
                <div
                  className="resource-type-badge"
                  style={{ background: resource.color }}
                >
                  <Icon size={14} />
                  <span>{resource.type}</span>
                </div>
              </div>

              <div className="resource-content">
                <h3 className="resource-title">{resource.title}</h3>
                <p className="resource-description">{resource.description}</p>
                <div className="resource-footer">
                  <span className="resource-read-time">
                    {resource.readTime}
                  </span>
                  {resource.link ? (
                    <a
                      className="resource-link-btn"
                      href={resource.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <span>View Resource</span>
                      <ArrowUpRight size={16} />
                    </a>
                  ) : (
                    <button
                      className="resource-link-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        navigate("/resources");
                      }}
                    >
                      <span>Browse Library</span>
                      <ArrowUpRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
        </div>
      )}
    </section>
  );
};

export default WellnessResources;
