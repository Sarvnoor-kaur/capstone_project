import { Link } from "react-router-dom";
import {
  Wind,
  NotebookPen,
  ClipboardList,
  MessageCircle,
  LifeBuoy,
  ChevronRight,
} from "lucide-react";
import "./WellnessActivities.css";

/** Shortcuts to the self-help tools, each linking to a real feature. */
const TOOLS = [
  {
    to: "/breathing",
    icon: Wind,
    title: "Breathing exercise",
    text: "A few minutes of paced breathing to settle your mind.",
  },
  {
    to: "/journal",
    icon: NotebookPen,
    title: "Write in your journal",
    text: "Put your thoughts down. Only you can read them.",
  },
  {
    to: "/assessments",
    icon: ClipboardList,
    title: "Take a self-assessment",
    text: "PHQ-9 and GAD-7 screenings with tracked results.",
  },
  {
    to: "/ai-chat",
    icon: MessageCircle,
    title: "Talk it through",
    text: "Chat with the AI companion, any time of day.",
  },
  {
    to: "/support",
    icon: LifeBuoy,
    title: "Book a counselor",
    text: "Request a session with a campus counselor.",
  },
];

const WellnessActivities = () => (
  <section className="card tools" aria-labelledby="tools-title">
    <div className="card-header">
      <div>
        <h2 className="card-title" id="tools-title">
          Tools
        </h2>
        <p className="card-subtitle">Quick ways to look after yourself</p>
      </div>
    </div>

    <ul className="tools__list">
      {TOOLS.map(({ to, icon: Icon, title, text }) => (
        <li key={to}>
          <Link to={to} className="tools__item">
            <span className="tools__icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="tools__body">
              <span className="tools__title">{title}</span>
              <span className="tools__text">{text}</span>
            </span>
            <ChevronRight size={16} className="tools__chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export default WellnessActivities;
