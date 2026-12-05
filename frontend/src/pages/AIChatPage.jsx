import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Send, Trash2, Bot, Heart, Info, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import PageHeader from "../components/ui/PageHeader";
import "./AIChatPage.css";

const GREETING =
  "Hello! I'm here to support you with any mental health or emotional wellbeing concerns. Whether you're feeling stressed, anxious, overwhelmed, or just need someone to talk to, I'm here to listen and help. How are you feeling today?";

const greetingMessage = () => ({
  role: "assistant",
  content: GREETING,
  timestamp: new Date().toISOString(),
  safetyAssessment: null,
});

const formatTime = (value) =>
  new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** Shown under an assistant reply when the safety screen flagged risk. */
const CrisisCard = () => (
  <div className="chat-crisis" role="region" aria-label="Crisis Support Resources">
    <p className="chat-crisis__title">
      <Heart size={16} aria-hidden="true" />
      Support Resources Available
    </p>
    <p className="chat-crisis__text">
      You don't have to go through this alone. If you're feeling overwhelmed, having thoughts of
      self-harm, or are in distress, confidential help is available 24/7.
    </p>
    <ul className="chat-crisis__lines">
      <li>
        <strong>National 988 Suicide & Crisis Lifeline</strong>
        <span>
          Call or text <strong>988</strong> (free, confidential, 24/7)
        </span>
      </li>
      <li>
        <strong>Crisis Text Line</strong>
        <span>
          Text <strong>HOME</strong> to <strong>741741</strong>
        </span>
      </li>
    </ul>
    <Link to="/support" className="btn btn-danger btn-sm">
      Connect with Campus Counselor
    </Link>
  </div>
);

const AIChatPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [chatOwnerId, setChatOwnerId] = useState(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  const userId = user?._id;

  // Keyed on the id, not the user object, so a new object for the same
  // student does not reload (and reset) the conversation.
  useEffect(() => {
    if (!userId) return;

    const savedMessages = localStorage.getItem(`aiChatMessages_${userId}`);
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        setMessages(Array.isArray(parsed) ? parsed : []);
      } catch {
        setMessages([]);
      }
    } else {
      setMessages([greetingMessage()]);
    }
    setChatOwnerId(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId || chatOwnerId !== userId) return;
    const key = `aiChatMessages_${userId}`;
    if (messages.some((message) => message.role === "user")) {
      localStorage.setItem(key, JSON.stringify(messages));
    } else {
      localStorage.removeItem(key);
    }
  }, [messages, userId, chatOwnerId]);

  // Grow the composer with its content, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputMessage]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const trimmedContent = inputMessage.trim();
    const userMessage = { role: "user", content: trimmedContent, timestamp: new Date().toISOString() };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);
    setError("");

    try {
      const response = await axios.post("/ai-chat", {
        message: userMessage.content,
        conversationHistory: messages,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.data.reply,
          timestamp: response.data.timestamp || new Date().toISOString(),
          safetyAssessment: response.data.safetyAssessment || null,
        },
      ]);
    } catch (err) {
      console.error("Failed to get AI response:", err);
      setError(err.response?.data?.message || "Failed to get response. Please try again.");
      // Put the student's message back so it isn't lost.
      setInputMessage(trimmedContent);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (!window.confirm("Are you sure you want to delete this conversation?")) return;
    if (userId) localStorage.removeItem(`aiChatMessages_${userId}`);
    setMessages([greetingMessage()]);
  };

  if (!user) {
    return (
      <div className="page">
        <div className="card empty-state">
          <p className="empty-state__title">Please log in</p>
          <p className="empty-state__text">You need to be signed in to use the AI companion.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page chat-page">
      <PageHeader
        eyebrow="Support"
        title="AI companion"
        subtitle="A private space to talk things through. It can't replace a counselor or emergency help."
        actions={
          <button type="button" onClick={handleClearChat} disabled={isLoading} className="btn btn-secondary">
            <Trash2 size={16} aria-hidden="true" />
            Delete Chat
          </button>
        }
      />

      <section className="card chat" aria-label="Conversation">
        <div className="chat__messages" aria-live="polite">
          {messages.map((msg, index) => {
            const isUser = msg.role === "user";
            return (
              <div key={index} className={`chat__group ${isUser ? "is-user" : "is-assistant"}`}>
                <div className="chat__row">
                  {!isUser && (
                    <span className="chat__avatar" aria-hidden="true">
                      <Bot size={16} />
                    </span>
                  )}
                  <div className="chat__bubble">
                    <p className="chat__text">{msg.content}</p>
                    <time className="chat__time" dateTime={msg.timestamp}>
                      {isUser ? "You" : "Companion"} · {formatTime(msg.timestamp)}
                    </time>
                  </div>
                </div>

                {!isUser && msg.safetyAssessment?.riskDetected === true && <CrisisCard />}

                {!isUser && msg.safetyAssessment && msg.safetyAssessment.riskDetected === null && (
                  <p className="chat__notice">
                    <Info size={14} aria-hidden="true" />
                    Safety screening was inconclusive or temporarily unavailable. Campus counseling and
                    24/7 crisis lines (988) are always accessible.
                  </p>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="chat__group is-assistant">
              <div className="chat__row">
                <span className="chat__avatar" aria-hidden="true">
                  <Bot size={16} />
                </span>
                <div className="chat__bubble">
                  <div className="typing-indicator" aria-label="Companion is typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="chat__composer">
          {error && (
            <div className="alert alert-danger chat__error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          <div className="chat__input-row">
            <label htmlFor="chat-input" className="visually-hidden">
              Message
            </label>
            <textarea
              id="chat-input"
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
              rows={1}
              disabled={isLoading}
              className="chat__input"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || isLoading}
              className="btn btn-primary btn-icon chat__send"
              aria-label="Send message"
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="chat__hint">
            Your chat history is kept in this browser; messages are sent to an AI service to generate
            replies. In a crisis, call 988 or <Link to="/support">contact a campus counselor</Link>.
          </p>
        </form>
      </section>
    </div>
  );
};

export default AIChatPage;
