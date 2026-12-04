import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import {
  ArrowRight,
  Activity,
  NotebookPen,
  MessageCircle,
  ClipboardList,
  Wind,
  LifeBuoy,
  ShieldCheck,
  EyeOff,
  Download,
  CheckCircle2,
} from "lucide-react";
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

const ProductPreview = () => (
  <div className="preview" aria-hidden="true">
    <div className="preview__bar">
      <span />
      <span />
      <span />
    </div>
    <div className="preview__body">
      <div className="preview__header">
        <div>
          <p className="preview__eyebrow">Today</p>
          <p className="preview__title">How are you feeling?</p>
        </div>
        <span className="preview__chip">3-day streak</span>
      </div>

      <div className="preview__moods">
        {["Very sad", "Sad", "Okay", "Happy", "Very happy"].map((label, index) => (
          <div key={label} className={`preview__mood ${index === 3 ? "is-selected" : ""}`}>
            <span className="preview__mood-dot" style={{ background: `var(--mood-${index + 1})` }} />
            {label}
          </div>
        ))}
      </div>

      <div className="preview__card">
        <div className="preview__card-head">
          <p className="preview__card-title">This week</p>
          <p className="preview__card-meta">Average 3.6 / 5</p>
        </div>
        <div className="preview__chart">
          {PREVIEW_WEEK.map((d) => (
            <div key={d.day} className="preview__col">
              <div className="preview__track">
                <div
                  className={`preview__fill ${d.day === "Sun" ? "is-today" : ""}`}
                  style={{ height: `${d.value * 20}%` }}
                />
              </div>
              <span className="preview__day">{d.day}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="preview__suggestion">
        <Wind size={16} />
        <div>
          <p className="preview__suggestion-title">Suggested: 4-7-8 breathing</p>
          <p className="preview__suggestion-text">3 minutes · helps before sleep</p>
        </div>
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
            <a href="#privacy">Privacy</a>
          </nav>

          <div className="landing-nav__actions">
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

        <section className="landing-section" id="privacy">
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
          <p className="landing-footer__copy">&copy; {year} Mentovya</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
