import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Activity,
  NotebookPen,
  BarChart3,
  Wind,
  ClipboardList,
  MessageCircle,
  BookOpen,
  LifeBuoy,
  User,
  ShieldCheck,
  Lock,
  Users,
  X,
  HelpCircle,
  Heart,
} from "lucide-react";
import "./PremiumSidebar.css";

const STUDENT_NAV = [
  {
    title: "Overview",
    items: [
      { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { path: "/wellness-plan", label: "Wellness plan", icon: Heart },
    ],
  },
  {
    title: "Wellbeing",
    items: [
      { path: "/mood", label: "Mood tracker", icon: Activity },
      { path: "/journal", label: "Journal", icon: NotebookPen },
      { path: "/analytics", label: "Analytics", icon: BarChart3 },
      { path: "/breathing", label: "Breathing", icon: Wind },
      { path: "/assessments", label: "Assessments", icon: ClipboardList, match: "/assessments" },
    ],
  },
  {
    title: "Support",
    items: [
      { path: "/ai-chat", label: "AI companion", icon: MessageCircle },
      { path: "/resources", label: "Resources", icon: BookOpen },
      { path: "/support", label: "Talk to a counselor", icon: LifeBuoy },
      { path: "/faq", label: "FAQ", icon: HelpCircle },
    ],
  },
  {
    title: "Account",
    items: [
      { path: "/profile", label: "Profile", icon: User },
      { path: "/consent", label: "Consent", icon: ShieldCheck },
      { path: "/privacy", label: "Privacy", icon: Lock },
    ],
  },
];

const COUNSELOR_NAV = [
  {
    title: "Workspace",
    items: [
      { path: "/admin", label: "Counselor hub", icon: Users },
      { path: "/resources", label: "Resources", icon: BookOpen },
      { path: "/faq", label: "FAQ", icon: HelpCircle },
    ],
  },
];

const PremiumSidebar = ({ isOpen, isMobile, toggleSidebar, userRole = "student" }) => {
  const location = useLocation();
  const sections = userRole === "counselor" ? COUNSELOR_NAV : STUDENT_NAV;
  const homePath = userRole === "counselor" ? "/admin" : "/dashboard";
  const expanded = isMobile || isOpen;

  const isActive = (item) =>
    item.match
      ? location.pathname.startsWith(item.match)
      : location.pathname === item.path;

  return (
    <>
      {isMobile && isOpen && (
        <div className="sidebar-backdrop" onClick={toggleSidebar} aria-hidden="true" />
      )}

      <aside
        className={`sidebar ${expanded ? "is-expanded" : "is-collapsed"} ${
          isMobile ? "is-drawer" : ""
        } ${isMobile && isOpen ? "is-open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="sidebar__brand">
          <Link to={homePath} className="brand" title="Mentovya">
            <span className="brand__mark" aria-hidden="true">M</span>
            {expanded && <span className="brand__name">Mentovya</span>}
          </Link>
          {isMobile && (
            <button
              type="button"
              className="sidebar__close"
              onClick={toggleSidebar}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar__nav">
          {sections.map((section) => (
            <div className="nav-group" key={section.title}>
              {expanded ? (
                <p className="nav-group__title">{section.title}</p>
              ) : (
                <div className="nav-group__divider" aria-hidden="true" />
              )}
              <ul className="nav-group__list">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={`nav-item ${active ? "is-active" : ""}`}
                        aria-current={active ? "page" : undefined}
                        title={expanded ? undefined : item.label}
                      >
                        <Icon className="nav-item__icon" size={18} strokeWidth={1.9} />
                        {expanded && <span className="nav-item__label">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {expanded && userRole !== "counselor" && (
          <div className="sidebar__footer">
            <p className="sidebar__help-title">Need to talk now?</p>
            <p className="sidebar__help-text">
              If you are in crisis, call{" "}
              <a href="tel:112" aria-label="Call 112, emergency services">112</a> (emergency) or
              Tele-MANAS{" "}
              <a href="tel:14416" aria-label="Call 14416, Tele-MANAS mental health helpline">14416</a>{" "}
              or <a href="tel:18008914416">1-800-891-4416</a> (free, 24/7).
            </p>
            <Link to="/support" className="sidebar__help-link">
              Request counselor support
            </Link>
          </div>
        )}
      </aside>
    </>
  );
};

export default PremiumSidebar;
