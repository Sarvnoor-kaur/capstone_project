import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "../api/axiosClient";
import { FiBookOpen, FiSearch, FiFilter } from "react-icons/fi";
import ResourceCard from "../components/ResourceCard";
import { MENTOVYA_EDUCATIONAL_RESOURCES } from "../data/mentalWellnessResources";

const ResourcesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resources, setResources] = useState([]);
  const [filteredResources, setFilteredResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const searchTerm = searchParams.get("search") || "";
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResources = async () => {
      try {
        const response = await axios.get("/resources");
        const data =
          response.data && response.data.length > 0
            ? response.data
            : MENTOVYA_EDUCATIONAL_RESOURCES;
        setResources(data);
        setFilteredResources(data);

        const uniqueCategories = [
          ...new Set(data.map((r) => r.category)),
        ];
        setCategories(uniqueCategories);
      } catch (err) {
        console.error("Failed to fetch resources from API, using curated dataset", err);
        setResources(MENTOVYA_EDUCATIONAL_RESOURCES);
        setFilteredResources(MENTOVYA_EDUCATIONAL_RESOURCES);
        const uniqueCategories = [
          ...new Set(MENTOVYA_EDUCATIONAL_RESOURCES.map((r) => r.category)),
        ];
        setCategories(uniqueCategories);
      } finally {
        setLoading(false);
      }
    };

    fetchResources();
  }, []);

  useEffect(() => {
    let result = resources;

    if (searchTerm) {
      result = result.filter(
        (resource) =>
          resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          resource.description
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          resource.tags?.some((tag) =>
            tag.toLowerCase().includes(searchTerm.toLowerCase())
          )
      );
    }

    if (selectedCategory) {
      result = result.filter(
        (resource) => resource.category === selectedCategory
      );
    }

    setFilteredResources(result);
  }, [searchTerm, selectedCategory, resources]);

  const handleSearchChange = (event) => {
    const nextSearchParams = new URLSearchParams(searchParams);
    const query = event.target.value;
    if (query) {
      nextSearchParams.set("search", query);
    } else {
      nextSearchParams.delete("search");
    }
    setSearchParams(nextSearchParams, { replace: true });
  };

  return (
    <>
      <div className="card mb-6">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
            alignItems: "center",
          }}
        >
          <div style={{ flex: "1 1 300px", position: "relative" }}>
            <FiSearch
              style={{
                position: "absolute",
                left: "1rem",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-tertiary)",
                fontSize: "1.25rem",
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: "2.75rem" }}
              placeholder="Search resources..."
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>

          <div style={{ flex: "0 0 200px", position: "relative" }}>
            <FiFilter
              style={{
                position: "absolute",
                left: "1rem",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-tertiary)",
                fontSize: "1.25rem",
                pointerEvents: "none",
                zIndex: 1,
              }}
            />
            <select
              className="form-select"
              style={{ paddingLeft: "2.75rem" }}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center" style={{ padding: "3rem" }}>
          <div className="loading-spinner" style={{ margin: "0 auto" }}></div>
        </div>
      ) : filteredResources.length > 0 ? (
        <div className="grid grid-cols-3" style={{ gap: "1.5rem" }}>
          {filteredResources.map((resource) => (
            <ResourceCard key={resource._id} resource={resource} />
          ))}
        </div>
      ) : (
        <div className="card text-center" style={{ padding: "3rem" }}>
          <FiBookOpen
            style={{
              fontSize: "3rem",
              color: "var(--text-tertiary)",
              marginBottom: "1rem",
            }}
          />
          <p style={{ color: "var(--text-secondary)" }}>
            No resources found matching your criteria.
          </p>
        </div>
      )}
    </>
  );
};

export default ResourcesPage;
