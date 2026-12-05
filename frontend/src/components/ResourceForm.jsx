import { useState } from "react";
import { AlertCircle } from "lucide-react";
import axios from "../api/axiosClient";

const EMPTY = { title: "", category: "", description: "", link: "", tags: "" };

/** Form for counselors to publish a resource to the student library. */
const ResourceForm = ({ onResourceSubmit, categories = [] }) => {
  const [formData, setFormData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const resourceData = {
        ...formData,
        tags: formData.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      };
      await axios.post("/resources", resourceData);
      setFormData(EMPTY);
      onResourceSubmit?.(resourceData);
    } catch (err) {
      setError(err.response?.data?.message || "The resource couldn't be published. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="resource-form">
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="resource-title" className="form-label">
          Title
        </label>
        <input
          type="text"
          id="resource-title"
          name="title"
          value={formData.title}
          onChange={handleChange}
          className="form-input"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="resource-category" className="form-label">
          Category
        </label>
        <input
          type="text"
          id="resource-category"
          name="category"
          value={formData.category}
          onChange={handleChange}
          placeholder="For example: Stress, Sleep, Anxiety"
          className="form-input"
          list="resource-categories"
          required
        />
        {categories.length > 0 && (
          <datalist id="resource-categories">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="resource-description" className="form-label">
          Description
        </label>
        <textarea
          id="resource-description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="One or two sentences on what students will find."
          className="form-textarea"
          rows={3}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="resource-link" className="form-label">
          Link <span className="text-muted">(optional)</span>
        </label>
        <input
          type="url"
          id="resource-link"
          name="link"
          value={formData.link}
          onChange={handleChange}
          placeholder="https://"
          className="form-input"
        />
      </div>

      <div className="form-group">
        <label htmlFor="resource-tags" className="form-label">
          Tags <span className="text-muted">(optional)</span>
        </label>
        <input
          type="text"
          id="resource-tags"
          name="tags"
          value={formData.tags}
          onChange={handleChange}
          placeholder="stress, exams, relaxation"
          className="form-input"
        />
        <p className="form-hint">Separate tags with commas.</p>
      </div>

      <div className="resource-form__actions">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Publishing…" : "Publish resource"}
        </button>
      </div>
    </form>
  );
};

export default ResourceForm;
