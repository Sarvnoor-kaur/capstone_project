import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import ThemeToggle from "../ui/ThemeToggle";
import "../../pages/AuthPages.css";

const POINTS = [
  "Track your mood and spot patterns over time",
  "Keep a journal that only you can read",
  "Reach a campus counselor when you need one",
];

/**
 * Two-column layout shared by the sign-in and sign-up pages:
 * a brand panel on the left (hidden on small screens) and the form on the right.
 */
const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="auth">
    <aside className="auth__panel">
      <Link to="/" className="brand brand--inverse">
        <span className="brand__mark" aria-hidden="true">M</span>
        <span className="brand__name">Mentovya</span>
      </Link>

      <div className="auth__panel-body">
        <h2 className="auth__panel-title">
          A private space to look after your mental wellbeing.
        </h2>
        <ul className="auth__points">
          {POINTS.map((point) => (
            <li key={point}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="auth__panel-note">
        Mentovya is not an emergency service. If you are in immediate danger, contact your
        local emergency number.
      </p>
    </aside>

    <main className="auth__main">
      <ThemeToggle className="theme-toggle--floating" />
      <div className="auth__mobile-brand">
        <Link to="/" className="brand">
          <span className="brand__mark" aria-hidden="true">M</span>
          <span className="brand__name">Mentovya</span>
        </Link>
      </div>

      <div className="auth__form-wrap">
        <Link to="/" className="auth__back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <h1 className="auth__title">{title}</h1>
        {subtitle && <p className="auth__subtitle">{subtitle}</p>}
        {children}
        {footer && <div className="auth__footer">{footer}</div>}
      </div>
    </main>
  </div>
);

export default AuthLayout;
