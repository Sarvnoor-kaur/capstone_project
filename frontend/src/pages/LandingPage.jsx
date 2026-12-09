import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import {
  ArrowRight,
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  EyeOff,
  LayoutDashboard,
  LifeBuoy,
  MessageCircle,
  NotebookPen,
  Search,
  ShieldCheck,
  TrendingUp,
  Wind,
} from "lucide-react";
import { MOOD_SCALE } from "../theme/chartTheme";
import { MOOD_ICONS } from "../theme/moodIcons";
import ThemeToggle from "../components/ui/ThemeToggle";
import SystemDiagram from "../components/landing/SystemDiagram";
import "./LandingPage.css";

const FEATURES = [
  {
    icon: Activity,
    title: "Mood tracking",
    text: "Log how you feel in seconds and see patterns build up over weeks and months.",
  },
  {
    icon: NotebookPen,
    title: "Private journal",
    text: "Write freely. Your journal is visible only to you, with tags and mood context.",
  },
  {
    icon: ClipboardList,
    title: "Self-assessments",
    text: "Take validated screenings such as PHQ-9 and GAD-7 and keep a history of results.",
  },
  {
    icon: MessageCircle,
    title: "AI companion",
    text: "A supportive conversation partner, with built-in safety checks and crisis resources.",
  },
  {
    icon: Wind,
    title: "Guided breathing",
    text: "Short, paced breathing exercises to steady yourself before an exam or after a long day.",
  },
  {
    icon: LifeBuoy,
    title: "Counselor support",
    text: "Request a session with a campus counselor and choose how you would like to meet.",
  },
];

const STEPS = [
  {
    title: "Check in",
    text: "Record your mood or write a short journal entry. It takes less than a minute.",
  },
  {
    title: "Understand your patterns",
    text: "Weekly insights show trends, triggers and what tends to help you.",
  },
  {
    title: "Get the right support",
    text: "Use self-guided tools, or reach a counselor when you need a person.",
  },
];

const PRIVACY_POINTS = [
  { icon: EyeOff, text: "Your journal is never shared with counselors." },
  { icon: ShieldCheck, text: "Mood sharing is opt-in and can be withdrawn at any time." },
  { icon: Download, text: "Export your data or request account deletion from settings." },
];

const PREVIEW_WEEK = [
  { day: "Mon", value: 3 },
  { day: "Tue", value: 2 },
  { day: "Wed", value: 3 },
  { day: "Thu", value: 4 },
  { day: "Fri", value: 4 },
  { day: "Sat", value: 5 },
  { day: "Sun", value: 4 },
];

const PREVIEW_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Mood tracker", icon: Activity },
  { label: "Journal", icon: NotebookPen },
  { label: "Analytics", icon: BarChart3 },
  { label: "Breathing", icon: Wind },
  { label: "Resources", icon: BookOpen },
];

const ProductPreview = () => (
  <div className="preview" aria-hidden="true">
    <aside className="preview__sidebar">
      <div className="preview__brand">
        <span className="preview__brand-mark">M</span>
        <span>Mentovya</span>
      </div>
      <p className="preview__nav-title">Overview</p>
      <nav className="preview__nav">
        {PREVIEW_NAV.map(({ label, icon: Icon, active }) => (
          <div
            key={label}
            className={`preview__nav-item ${active ? "is-active" : ""}`}
          >
            <Icon size={13} strokeWidth={2} />
            <span>{label}</span>
          </div>
        ))}
      </nav>
    </aside>

    <div className="preview__main">
      <div className="preview__topbar">
        <div className="preview__search">
          <Search size={12} />
          <span>Search resources</span>
        </div>
        <span className="preview__avatar">A</span>
      </div>

      <div className="preview__content">
        <div className="preview__page-header">
          <div>
            <p className="preview__eyebrow">MONDAY, MAY 12</p>
            <p className="preview__greeting">Good morning, Alex</p>
          </div>
          <span className="preview__action">+ Journal entry</span>
        </div>

        <div className="preview__stats">
          <div className="preview__stat">
            <span className="preview__stat-label">7-day average</span>
            <span className="preview__stat-value">4.2 <small>/ 5</small></span>
            <TrendingUp size={12} className="preview__stat-icon" />
          </div>
          <div className="preview__stat">
            <span className="preview__stat-label">Current streak</span>
            <span className="preview__stat-value">3 <small>days</small></span>
            <CalendarDays size={12} className="preview__stat-icon" />
          </div>
          <div className="preview__stat">
            <span className="preview__stat-label">Total check-ins</span>
            <span className="preview__stat-value">15</span>
            <CheckCircle2 size={12} className="preview__stat-icon" />
          </div>
        </div>

        <section className="preview__panel">
          <div className="preview__panel-head">
            <div>
              <p className="preview__panel-title">Daily check-in</p>
              <p className="preview__panel-subtitle">How are you feeling right now?</p>
            </div>
            <span className="preview__chip">Today</span>
          </div>
          <div className="preview__moods">
            {MOOD_SCALE.map((mood) => {
              const Icon = MOOD_ICONS[mood.value];
              return (
                <div
                  key={mood.value}
                  className={`preview__mood ${mood.value === 4 ? "is-selected" : ""}`}
                  style={{ "--mood-color": mood.color }}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{mood.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="preview__panel preview__analytics">
          <div className="preview__panel-head">
            <div>
              <p className="preview__panel-title">Mood analytics</p>
              <p className="preview__panel-subtitle">Your check-ins this week</p>
            </div>
            <span className="preview__analytics-link">View all</span>
          </div>
          <div className="preview__chart">
            {PREVIEW_WEEK.map((day) => (
              <div key={day.day} className="preview__chart-column">
                <div className="preview__chart-track">
                  <div
                    className={`preview__chart-bar ${day.day === "Sun" ? "is-today" : ""}`}
                    style={{ height: `${day.value * 20}%` }}
                  />
                </div>
                <span>{day.day}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  </div>
);

const LandingPage = () => {
  const { user } = useAuth();
  const homePath = user?.role === "counselor" ? "/admin" : "/dashboard";
  const year = new Date().getFullYear();

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-container landing-nav__inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">M</span>
            <span className="brand__name">Mentovya</span>
          </Link>

          <nav className="landing-nav__links" aria-label="Sections">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#care-flow">Safety &amp; care</a>
            <a href="#privacy">Privacy</a>
            <Link to="/faq">FAQ</Link>
          </nav>

          <div className="landing-nav__actions">
            <ThemeToggle />
            {!user ? (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get started
                </Link>
              </>
            ) : (
              <Link to={homePath} className="btn btn-primary">
                Go to dashboard
              </Link>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero__grid">
            <div className="landing-hero__content">
              <p className="landing-eyebrow">Student mental wellbeing platform</p>
              <h1 className="landing-hero__title">
                Support for your mental wellbeing, whenever you need it.
              </h1>
              <p className="landing-hero__subtitle">
                Mentovya brings mood tracking, journaling, self-assessments and access to
                campus counselors together in one private, easy-to-use space.
              </p>

              <div className="landing-hero__actions">
                {!user ? (
                  <>
                    <Link to="/register" className="btn btn-primary btn-lg">
                      Create free account <ArrowRight size={18} />
                    </Link>
                    <Link to="/login" className="btn btn-secondary btn-lg">
                      Sign in
                    </Link>
                  </>
                ) : (
                  <Link to={homePath} className="btn btn-primary btn-lg">
                    Go to dashboard <ArrowRight size={18} />
                  </Link>
                )}
              </div>

              <ul className="landing-hero__trust">
                <li>
                  <CheckCircle2 size={16} /> Private by default
                </li>
                <li>
                  <CheckCircle2 size={16} /> You control what you share
                </li>
                <li>
                  <CheckCircle2 size={16} /> Free for students
                </li>
              </ul>
            </div>

            <div className="landing-hero__visual">
              <ProductPreview />
            </div>
          </div>
        </section>

        <section className="landing-section" id="features">
          <div className="landing-container">
            <div className="landing-section__header">
              <p className="landing-eyebrow">Features</p>
              <h2 className="landing-section__title">Everything in one place</h2>
              <p className="landing-section__subtitle">
                Practical tools for everyday wellbeing, and a clear path to professional
                support when you need it.
              </p>
            </div>

            <div className="feature-grid">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <article key={title} className="feature">
                  <span className="feature__icon">
                    <Icon size={20} />
                  </span>
                  <h3 className="feature__title">{title}</h3>
                  <p className="feature__text">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-section--muted" id="how-it-works">
          <div className="landing-container">
            <div className="landing-section__header">
              <p className="landing-eyebrow">How it works</p>
              <h2 className="landing-section__title">Small steps, every day</h2>
            </div>

            <ol className="steps">
              {STEPS.map((step, index) => (
                <li key={step.title} className="step">
                  <span className="step__number">{index + 1}</span>
                  <h3 className="step__title">{step.title}</h3>
                  <p className="step__text">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing-section" id="care-flow">
          <div className="landing-container">
            <div className="landing-section__header">
              <p className="landing-eyebrow">Safety &amp; care flow</p>
              <h2 className="landing-section__title">
                Support that matches how you are feeling
              </h2>
              <p className="landing-section__subtitle">
                From everyday study stress handled by the AI companion to high-risk moments
                that connect you straight to a campus counselor, you always get the right care.
              </p>
            </div>

            <SystemDiagram />
          </div>
        </section>

        <section className="landing-section landing-section--muted" id="privacy">
          <div className="landing-container privacy-block">
            <div>
              <p className="landing-eyebrow">Privacy</p>
              <h2 className="landing-section__title">Your data stays yours</h2>
              <p className="landing-section__subtitle">
                Mentovya is built around consent. You decide what, if anything, is shared
                with your counselor.
              </p>
            </div>
            <ul className="privacy-list">
              {PRIVACY_POINTS.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <span className="privacy-list__icon">
                    <Icon size={18} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-cta">
          <div className="landing-container landing-cta__inner">
            <div>
              <h2 className="landing-cta__title">Start looking after your wellbeing today</h2>
              <p className="landing-cta__text">It takes less than a minute to create an account.</p>
            </div>
            {!user ? (
              <Link to="/register" className="btn btn-lg landing-cta__button">
                Create free account <ArrowRight size={18} />
              </Link>
            ) : (
              <Link to={homePath} className="btn btn-lg landing-cta__button">
                Go to dashboard <ArrowRight size={18} />
              </Link>
            )}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer__inner">
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">M</span>
            <span className="brand__name">Mentovya</span>
          </div>
          <p className="landing-footer__note">
            Mentovya is not an emergency service. If you or someone else is in immediate
            danger, contact your local emergency number.
          </p>
          <Link to="/faq" className="landing-footer__link">
            FAQ
          </Link>
          <p className="landing-footer__copy">&copy; {year} Mentovya</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
