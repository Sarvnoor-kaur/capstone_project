import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import PremiumSidebar from "./PremiumSidebar";
import PremiumTopbar from "./PremiumTopbar";
import "./PremiumLayout.css";

const MOBILE_QUERY = "(max-width: 1024px)";

const isMobileViewport = () =>
  typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches;

const PremiumLayout = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(isMobileViewport);
  // Desktop: sidebar starts expanded. Mobile: starts hidden (off-canvas).
  const [sidebarOpen, setSidebarOpen] = useState(() => !isMobileViewport());

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const onChange = (event) => {
      setIsMobile(event.matches);
      setSidebarOpen(!event.matches);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // On small screens, close the drawer after navigating. Done during render
  // (not in an effect) so the closed drawer never paints on the new page.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (location.pathname !== lastPath) {
    setLastPath(location.pathname);
    if (isMobile) setSidebarOpen(false);
  }

  const toggleSidebar = () => setSidebarOpen((open) => !open);

  return (
    <div className={`app-shell ${isMobile ? "is-mobile" : ""}`}>
      <PremiumSidebar
        isOpen={sidebarOpen}
        isMobile={isMobile}
        toggleSidebar={toggleSidebar}
        userRole={user?.role}
      />

      <div
        className={`app-main ${
          !isMobile && sidebarOpen ? "sidebar-expanded" : ""
        } ${!isMobile && !sidebarOpen ? "sidebar-collapsed" : ""}`}
      >
        <PremiumTopbar toggleSidebar={toggleSidebar} sidebarOpen={sidebarOpen} />

        <main className="app-content" id="main-content">
          <div className="app-content__inner">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default PremiumLayout;
