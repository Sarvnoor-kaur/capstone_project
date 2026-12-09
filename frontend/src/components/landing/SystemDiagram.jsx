import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  HeartHandshake,
  MessageCircleHeart,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Sparkles,
  UserCheck,
  Wind,
} from "lucide-react";
import "./SystemDiagram.css";

const STEP_DETAILS = {
  share: {
    title: "1. You Share What Is On Your Mind",
    badge: "Private Entry",
    description:
      "Start a conversation with your AI companion, log your mood, or reflect on your day in a safe, judgment-free space.",
  },
  understand: {
    title: "2. Emotion & Safety Check",
    badge: "Always On",
    description:
      "Mentovya listens for emotional cues—like stress, sadness, or overwhelm—and checks if you need extra support right away.",
  },
  route: {
    title: "3. Choosing the Right Level of Care",
    badge: "Personalized Routing",
    description:
      "Instead of giving every student the same generic reply, Mentovya adapts your support based on how intense things feel.",
  },
  low: {
    title: "Low Risk -> Supportive AI & Self-Care",
    badge: "Everyday Support",
    description:
      "For everyday study stress or mild low moods, you get empathetic AI conversation, guided breathing, and wellness activities.",
  },
  medium: {
    title: "Medium Risk -> Careful Guidance & Counselor Option",
    badge: "Extra Care",
    description:
      "When stress builds up, the AI responds with extra care, suggests calming exercises, and makes it one click to book a counselor.",
  },
  high: {
    title: "High Risk -> Priority Human Counselor Support",
    badge: "Human-in-the-Loop",
    description:
      "If signs of severe distress appear, Mentovya immediately alerts an on-duty campus counselor and shows direct crisis support options.",
  },
};

const SystemDiagram = () => {
  const [selectedStep, setSelectedStep] = useState("high");

  const activeInfo = STEP_DETAILS[selectedStep] || STEP_DETAILS.high;

  const nodeProps = (id, extraClass = "") => ({
    type: "button",
    onClick: () => setSelectedStep(id),
    className: `diagram-node ${extraClass} ${selectedStep === id ? "is-selected" : ""}`,
  });

  return (
    <div className="system-diagram">
      <div className="system-diagram__bar">
        <div className="system-diagram__heading">
          <ShieldCheck size={17} aria-hidden="true" />
          <span>How Mentovya Matches You With the Right Support</span>
        </div>
        <span className="system-diagram__hint">Click any step to see how it helps you</span>
      </div>

      <div className="diagram-canvas" aria-label="Student support flow diagram">
        {/* Top Row: Student Journey Input -> Understanding -> Care Level */}
        <div className="diagram-tier">
          <span className="diagram-tier__label">Step 1 · Understanding How You Feel</span>
          <div className="diagram-flow">
            <button {...nodeProps("share", "diagram-node--teal")}>
              <span className="diagram-node__icon">
                <MessageCircleHeart size={18} />
              </span>
              <div>
                <span className="diagram-node__title">You Send a Message</span>
                <span className="diagram-node__meta">Share thoughts or mood freely</span>
              </div>
            </button>

            <ArrowRight size={18} className="diagram-arrow" aria-hidden="true" />

            <button {...nodeProps("understand", "diagram-node--purple")}>
              <span className="diagram-node__icon">
                <Sparkles size={18} />
              </span>
              <div>
                <span className="diagram-node__title">Emotion &amp; Safety Check</span>
                <span className="diagram-node__meta">Spots stress &amp; distress signals</span>
              </div>
            </button>

            <ArrowRight size={18} className="diagram-arrow" aria-hidden="true" />

            <button {...nodeProps("route", "diagram-node--indigo")}>
              <span className="diagram-node__icon">
                <UserCheck size={18} />
              </span>
              <div>
                <span className="diagram-node__title">Support Level Check</span>
                <span className="diagram-node__meta">Low, Medium, or High risk</span>
              </div>
            </button>
          </div>
        </div>

        <div className="diagram-connector-down" aria-hidden="true">
          <span className="diagram-connector-pill">
            <ArrowDown size={14} /> Support Adapts Automatically to Your Needs
          </span>
        </div>

        {/* Bottom Row: 3 Clear User Outcomes */}
        <div className="diagram-risk-grid">
          <button {...nodeProps("low", "diagram-risk-card diagram-risk-card--low")}>
            <div className="diagram-risk-card__top">
              <span className="diagram-pill diagram-pill--safe">Low Risk</span>
              <Smile size={17} />
            </div>
            <h4>AI Companion &amp; Self-Care</h4>
            <p>
              Chat through everyday stress with the AI companion, try guided breathing, and
              build healthy daily habits.
            </p>
            <div className="diagram-risk-card__outcome">
              <Wind size={14} aria-hidden="true" />
              <span>Instant AI &amp; self-guided tools</span>
            </div>
          </button>

          <button {...nodeProps("medium", "diagram-risk-card diagram-risk-card--med")}>
            <div className="diagram-risk-card__top">
              <span className="diagram-pill diagram-pill--med">Medium Risk</span>
              <ShieldAlert size={17} />
            </div>
            <h4>Extra Care + Counselor Option</h4>
            <p>
              Receive gentler, grounding AI guidance along with an easy, optional prompt to
              schedule time with a counselor.
            </p>
            <div className="diagram-risk-card__outcome">
              <Sparkles size={14} aria-hidden="true" />
              <span>AI grounding + optional human check-in</span>
            </div>
          </button>

          <button {...nodeProps("high", "diagram-risk-card diagram-risk-card--high")}>
            <div className="diagram-risk-card__top">
              <span className="diagram-pill diagram-pill--high">High Risk</span>
              <HeartHandshake size={17} />
            </div>
            <h4>Go to a Campus Counselor</h4>
            <p>
              Immediately alerts a campus counselor for human support and highlights free,
              24/7 crisis helpline numbers.
            </p>
            <div className="diagram-risk-card__outcome">
              <PhoneCall size={14} aria-hidden="true" />
              <span>Direct human counselor escalation</span>
            </div>
          </button>
        </div>
      </div>

      {/* Selected step explanation footer */}
      <div className="system-diagram__inspector" aria-live="polite">
        <span className="inspector-badge">{activeInfo.badge}</span>
        <div className="inspector-text">
          <strong>{activeInfo.title}:</strong> {activeInfo.description}
        </div>
      </div>
    </div>
  );
};

export default SystemDiagram;
