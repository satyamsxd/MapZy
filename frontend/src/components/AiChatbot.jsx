import { useState, useRef, useEffect } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export default function AiChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "👋 Hi! I'm **MapZy AI Assistant**. I can help you with complaint stats, route safety, hotspots, and more.\n\nTry asking me anything!",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      fetchSuggestions();
    }
  }, [isOpen]);

  const fetchSuggestions = async () => {
    try {
      const token = localStorage.getItem("mapzy_token");
      const res = await axios.get(`${API_URL}/api/chatbot/suggestions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuggestions(res.data.suggestions || []);
    } catch {
      setSuggestions([
        "📊 Show complaint statistics",
        "🧭 How does route planning work?",
        "ℹ️ What is MapZy?",
      ]);
    }
  };

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed || isLoading) return;

    const userMsg = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const token = localStorage.getItem("mapzy_token");

      // Build history: skip the initial welcome message (index 0),
      // only include actual conversation exchanges
      const history = messages.slice(1).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        content: m.content,
      }));

      const res = await axios.post(
        `${API_URL}/api/chatbot/message`,
        { message: trimmed, history },
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 30000,
        }
      );

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.reply || "No response received." },
      ]);
    } catch (err) {
      console.error("Chatbot error:", err);
      const errorMsg = err.response?.data?.reply
        || err.response?.data?.error
        || "😔 Sorry, I'm having trouble connecting right now. Please try again in a moment.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: errorMsg },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Simple markdown bold/italic/bullet renderer
  const renderMarkdown = (text) => {
    if (!text) return null;
    return text.split("\n").map((line, i) => {
      let processed = line
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:4px;font-size:0.85em">$1</code>');

      if (line.startsWith("- ") || line.startsWith("• ")) {
        processed = `<span style="padding-left:8px;display:block">${processed}</span>`;
      }

      return (
        <span key={i}>
          <span dangerouslySetInnerHTML={{ __html: processed }} />
          {i < text.split("\n").length - 1 && <br />}
        </span>
      );
    });
  };

  return (
    <>
      {/* ── Chat Window ── */}
      <div
        style={{
          position: "fixed",
          bottom: isOpen ? "24px" : "-600px",
          right: "24px",
          width: "400px",
          maxWidth: "calc(100vw - 32px)",
          height: "560px",
          maxHeight: "calc(100vh - 100px)",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          borderRadius: "20px",
          overflow: "hidden",
          boxShadow: "0 25px 60px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.1)",
          background: "#ffffff",
          transition: "bottom 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease",
          opacity: isOpen ? 1 : 0,
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)",
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: "rgba(255,255,255,0.2)",
                backdropFilter: "blur(10px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
              }}
            >
              🤖
            </div>
            <div>
              <div style={{ color: "white", fontWeight: 700, fontSize: "15px" }}>
                MapZy AI
              </div>
              <div style={{ color: "rgba(255,255,255,0.75)", fontSize: "11px", fontWeight: 500 }}>
                {isLoading ? "Thinking..." : "Online • Powered by Gemini"}
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            style={{
              color: "rgba(255,255,255,0.8)",
              background: "rgba(255,255,255,0.15)",
              border: "none",
              width: "32px",
              height: "32px",
              borderRadius: "10px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => (e.target.style.background = "rgba(255,255,255,0.25)")}
            onMouseLeave={(e) => (e.target.style.background = "rgba(255,255,255,0.15)")}
          >
            ✕
          </button>
        </div>

        {/* Messages */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px",
            background: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                alignItems: "flex-end",
                gap: "8px",
              }}
            >
              {msg.role === "assistant" && (
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #6366f1, #a855f7)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "14px",
                    flexShrink: 0,
                  }}
                >
                  🤖
                </div>
              )}
              <div
                style={{
                  maxWidth: "78%",
                  padding: "12px 16px",
                  borderRadius:
                    msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                  background:
                    msg.role === "user"
                      ? "linear-gradient(135deg, #6366f1, #8b5cf6)"
                      : "#ffffff",
                  color: msg.role === "user" ? "white" : "#1e293b",
                  fontSize: "13.5px",
                  lineHeight: "1.55",
                  boxShadow:
                    msg.role === "user"
                      ? "0 2px 12px rgba(99,102,241,0.3)"
                      : "0 1px 4px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.04)",
                  wordBreak: "break-word",
                }}
              >
                {renderMarkdown(msg.content)}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isLoading && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "10px",
                  background: "linear-gradient(135deg, #6366f1, #a855f7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "14px",
                  flexShrink: 0,
                }}
              >
                🤖
              </div>
              <div
                style={{
                  padding: "14px 20px",
                  borderRadius: "18px 18px 18px 4px",
                  background: "#ffffff",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                  display: "flex",
                  gap: "5px",
                  alignItems: "center",
                }}
              >
                {[0, 1, 2].map((j) => (
                  <span
                    key={j}
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: "#a78bfa",
                      display: "inline-block",
                      animation: `chatbotBounce 1.2s ${j * 0.15}s infinite ease-in-out`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 2 && suggestions.length > 0 && (
          <div
            style={{
              padding: "8px 16px",
              background: "#ffffff",
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              gap: "6px",
              flexWrap: "wrap",
              flexShrink: 0,
            }}
          >
            {suggestions.slice(0, 4).map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                disabled={isLoading}
                style={{
                  padding: "6px 12px",
                  fontSize: "11.5px",
                  borderRadius: "20px",
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#6366f1",
                  cursor: "pointer",
                  fontWeight: 600,
                  transition: "all 0.2s",
                  whiteSpace: "nowrap",
                  fontFamily: "inherit",
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = "#eef2ff";
                  e.target.style.borderColor = "#c7d2fe";
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = "#f8fafc";
                  e.target.style.borderColor = "#e2e8f0";
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div
          style={{
            padding: "12px 16px",
            background: "#ffffff",
            borderTop: "1px solid #f1f5f9",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexShrink: 0,
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about complaints, routes, hotspots..."
            disabled={isLoading}
            style={{
              flex: 1,
              padding: "10px 16px",
              borderRadius: "14px",
              border: "1.5px solid #e2e8f0",
              fontSize: "13.5px",
              outline: "none",
              transition: "border-color 0.2s, box-shadow 0.2s",
              fontFamily: "inherit",
              background: "#f8fafc",
            }}
            onFocus={(e) => {
              e.target.style.borderColor = "#a78bfa";
              e.target.style.boxShadow = "0 0 0 3px rgba(167,139,250,0.15)";
              e.target.style.background = "#ffffff";
            }}
            onBlur={(e) => {
              e.target.style.borderColor = "#e2e8f0";
              e.target.style.boxShadow = "none";
              e.target.style.background = "#f8fafc";
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={isLoading || !input.trim()}
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "14px",
              background:
                isLoading || !input.trim()
                  ? "#e2e8f0"
                  : "linear-gradient(135deg, #6366f1, #8b5cf6)",
              border: "none",
              color: "white",
              cursor: isLoading || !input.trim() ? "default" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
              flexShrink: 0,
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Floating Action Button ── */}
      <button
        id="chatbot-fab"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          width: "60px",
          height: "60px",
          borderRadius: "20px",
          background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)",
          border: "none",
          color: "white",
          cursor: "pointer",
          zIndex: isOpen ? 0 : 10000,
          boxShadow: "0 8px 32px rgba(99,102,241,0.4), 0 0 0 4px rgba(99,102,241,0.1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          opacity: isOpen ? 0 : 1,
          transform: isOpen ? "scale(0.8) rotate(90deg)" : "scale(1) rotate(0deg)",
        }}
        onMouseEnter={(e) => {
          if (!isOpen) e.currentTarget.style.transform = "scale(1.08)";
        }}
        onMouseLeave={(e) => {
          if (!isOpen) e.currentTarget.style.transform = "scale(1)";
        }}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>

      {/* ── Animations ── */}
      <style>{`
        @keyframes chatbotBounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
        @keyframes chatbotPulse {
          0%, 100% { box-shadow: 0 8px 32px rgba(99,102,241,0.4), 0 0 0 4px rgba(99,102,241,0.1); }
          50% { box-shadow: 0 8px 32px rgba(99,102,241,0.5), 0 0 0 8px rgba(99,102,241,0.08); }
        }
        #chatbot-fab {
          animation: chatbotPulse 3s infinite ease-in-out;
        }
        #chatbot-fab:hover {
          animation: none;
        }
      `}</style>
    </>
  );
}
