import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Search,
  User,
  Lock,
  LogOut,
  ChevronDown,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import ThemeToggle from "../ui/ThemeToggle";
import "./PremiumTopbar.css";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";

const formatRole = (role) =>
  role ? role.charAt(0).toUpperCase() + role.slice(1) : "Student";

const PremiumTopbar = ({ toggleSidebar, sidebarOpen = true }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const menuRef = useRef(null);

  // Close the account menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? `/resources?search=${encodeURIComponent(query)}` : "/resources");
  };

  const go = (path) => {
    navigate(path);
    setMenuOpen(false);
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-button topbar__toggle"
          onClick={toggleSidebar}
          aria-label={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
          title={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
        >
          <span className="topbar__toggle-desktop">
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </span>
          <span className="topbar__toggle-mobile">
            <Menu size={18} />
          </span>
        </button>

        <form className="topbar__search" onSubmit={handleSearch} role="search">
          <Search className="topbar__search-icon" size={16} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search resources"
            aria-label="Search resources"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </div>

      <div className="topbar__right" ref={menuRef}>
        <ThemeToggle />
        <button
          type="button"
          className="account-trigger"
          onClick={() => setMenuOpen((open) => !open)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <span className="avatar" aria-hidden="true">
            {getInitials(user?.name)}
          </span>
          <span className="account-trigger__text">
            <span className="account-trigger__name">{user?.name || "User"}</span>
            <span className="account-trigger__role">{formatRole(user?.role)}</span>
          </span>
          <ChevronDown
            size={16}
            className={`account-trigger__chevron ${menuOpen ? "is-open" : ""}`}
            aria-hidden="true"
          />
        </button>

        {menuOpen && (
          <div className="account-menu" role="menu">
            <div className="account-menu__header">
              <p className="account-menu__name">{user?.name}</p>
              <p className="account-menu__email">{user?.email}</p>
            </div>
            {user?.role === "student" && (
              <div className="account-menu__group">
                <button type="button" role="menuitem" className="account-menu__item" onClick={() => go("/profile")}>
                  <User size={16} />
                  <span>Profile</span>
                </button>
                <button type="button" role="menuitem" className="account-menu__item" onClick={() => go("/privacy")}>
                  <Lock size={16} />
                  <span>Privacy settings</span>
                </button>
              </div>
            )}
            <div className="account-menu__group">
              <button
                type="button"
                role="menuitem"
                className="account-menu__item account-menu__item--danger"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default PremiumTopbar;
