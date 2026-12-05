import React from "react";
import { AlertTriangle } from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page" style={{ maxWidth: 560, paddingTop: "4rem" }}>
          <div className="card empty-state" role="alert">
            <div className="empty-state__icon" style={{ color: "var(--color-danger)", background: "var(--color-danger-bg)" }}>
              <AlertTriangle size={22} />
            </div>
            <h2 className="empty-state__title">Something went wrong</h2>
            <p className="empty-state__text">
              {this.state.error?.message ||
                "An unexpected error occurred while loading this view."}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
