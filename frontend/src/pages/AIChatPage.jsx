import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import { FiSend, FiTrash2, FiUser, FiCpu } from "react-icons/fi";

const AIChatPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [chatOwnerId, setChatOwnerId] = useState(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (!user || !user._id) return;

    const userChatKey = `aiChatMessages_${user._id}`;
    const savedMessages = localStorage.getItem(userChatKey);

    if (savedMessages) {
      try {
        const parsedMessages = JSON.parse(savedMessages);
        setMessages(Array.isArray(parsedMessages) ? parsedMessages : []);
      } catch {
        setMessages([]);
      }
    } else {
      setMessages([
        {
          role: "assistant",
          content:
            "Hello! I'm here to support you with any mental health or emotional wellbeing concerns. Whether you're feeling stressed, anxious, overwhelmed, or just need someone to talk to, I'm here to listen and help. How are you feeling today?",
          timestamp: new Date().toISOString(),
          safetyAssessment: null,
        },
      ]);
    }
    setChatOwnerId(user._id);
  }, [user]);

  useEffect(() => {
    if (!user?._id || chatOwnerId !== user._id) return;

    const userChatKey = `aiChatMessages_${user._id}`;
    if (messages.some((message) => message.role === "user")) {
      localStorage.setItem(userChatKey, JSON.stringify(messages));
    } else {
      localStorage.removeItem(userChatKey);
    }
  }, [messages, user, chatOwnerId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!inputMessage.trim() || isLoading) return;

    const trimmedContent = inputMessage.trim();

    const userMessage = {
      role: "user",
      content: trimmedContent,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);
    setError("");

    try {
      const response = await axios.post("/ai-chat", {
        message: userMessage.content,
        conversationHistory: messages,
      });

      const aiMessage = {
        role: "assistant",
        content: response.data.reply,
        timestamp: response.data.timestamp || new Date().toISOString(),
        safetyAssessment: response.data.safetyAssessment || null,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error("Failed to get AI response:", err);
      setError(
        err.response?.data?.message ||
        "Failed to get response. Please try again."
      );

      // Preserve original student message in input box so it is not lost
      setInputMessage(trimmedContent);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("Are you sure you want to delete this conversation?")) {
      // Clear user-specific chat history
      if (user && user._id) {
        const userChatKey = `aiChatMessages_${user._id}`;
        localStorage.removeItem(userChatKey);
      }

      setMessages([
        {
          role: "assistant",
          content:
            "Hello! I'm here to support you with any mental health or emotional wellbeing concerns. Whether you're feeling stressed, anxious, overwhelmed, or just need someone to talk to, I'm here to listen and help. How are you feeling today?",
          timestamp: new Date().toISOString(),
          safetyAssessment: null,
        },
      ]);
    }
  };

  if (!user) {
    return (
      <div className="page-container-full">
        <div className="ai-chat-page">
          <div className="ai-chat-background"></div>
          <div
            className="ai-chat-wrapper"
            style={{ justifyContent: "center", alignItems: "center" }}
          >
            <div
              className="card"
              style={{
                zIndex: 2,
                background: "rgba(255,255,255,0.9)",
                backdropFilter: "blur(10px)",
              }}
            >
              <h2>Please Log In</h2>
              <p>You need to be logged in to access AI Chat Support.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container-full">
      <div className="ai-chat-page">
        <div className="ai-chat-background"></div>
        <div className="ai-chat-wrapper">
          <div className="ai-chat-header">
            <div className="header-content">
              <h1
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <FiCpu style={{ fontSize: "1.75rem" }} /> AI Mental Health
                Support
              </h1>
              <p className="subtitle">
                Chat with our AI assistant about mental health, stress, anxiety,
                and emotional wellbeing
              </p>
            </div>
            <button
              onClick={handleClearChat}
              disabled={isLoading}
              className="btn btn-secondary btn-small"
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <FiTrash2 /> Delete Chat
            </button>
          </div>

          <div className="ai-chat-container">
            <div className="messages-container">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`message ${msg.role === "user" ? "user-message" : "ai-message"
                    }`}
                >
                  <div className="message-avatar">
                    {msg.role === "user" ? <FiUser /> : <FiCpu />}
                  </div>
                  <div className="message-content">
                    <div className="message-text">{msg.content}</div>
                    <div className="message-timestamp">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="message ai-message">
                  <div className="message-avatar">
                    <FiCpu />
                  </div>
                  <div className="message-content">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {error && (
              <div
                className="chat-error"
                style={{ padding: "0 20px", color: "var(--danger)" }}
              >
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="message-input-form">
              <div className="input-wrapper">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
                  rows="1"
                  disabled={isLoading}
                  className="message-input"
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isLoading}
                  className="send-button"
                  aria-label="Send message"
                >
                  <FiSend />
                </button>
              </div>
              <div className="input-hint">
                Ask me about stress management, coping strategies, anxiety,
                study-life balance, or any mental health concerns
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChatPage;
