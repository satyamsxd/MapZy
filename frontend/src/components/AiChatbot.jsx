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

      {/* ── Floating Action Button — Eye-Catching AI Avatar ── */}
      {!isOpen && (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            zIndex: 10000,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "8px",
            pointerEvents: "none",
          }}
        >
          {/* Tooltip label */}
          <div
            className="chatbot-tooltip"
            style={{
              background: "rgba(30, 27, 75, 0.92)",
              backdropFilter: "blur(12px)",
              color: "white",
              padding: "8px 16px",
              borderRadius: "12px 12px 4px 12px",
              fontSize: "13px",
              fontWeight: 600,
              letterSpacing: "0.01em",
              whiteSpace: "nowrap",
              pointerEvents: "auto",
              cursor: "pointer",
              boxShadow: "0 4px 20px rgba(99,102,241,0.25)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
            onClick={() => setIsOpen(true)}
          >
            <span style={{ fontSize: "15px" }}>&#10024;</span>
            Ask MapZy AI
          </div>

          {/* Main FAB container */}
          <div
            style={{
              position: "relative",
              width: "68px",
              height: "68px",
              pointerEvents: "auto",
            }}
          >
            {/* Outer ping ring */}
            <div className="chatbot-ping-ring" />

            {/* Orbital ring */}
            <div className="chatbot-orbit-ring">
              <div className="chatbot-orbit-dot" />
              <div className="chatbot-orbit-dot chatbot-orbit-dot-2" />
            </div>

            {/* Sparkle particles */}
            <div className="chatbot-sparkle chatbot-sparkle-1">&#10022;</div>
            <div className="chatbot-sparkle chatbot-sparkle-2">&#10022;</div>
            <div className="chatbot-sparkle chatbot-sparkle-3">&#9889;</div>

            {/* The button itself */}
            <button
              id="chatbot-fab"
              onClick={() => setIsOpen(true)}
              aria-label="Open MapZy AI Assistant"
              style={{
                position: "relative",
                width: "68px",
                height: "68px",
                borderRadius: "22px",
                background: "linear-gradient(135deg, #6366f1 0%, #7c3aed 40%, #a855f7 100%)",
                border: "2.5px solid rgba(255,255,255,0.25)",
                color: "white",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
                zIndex: 2,
                overflow: "hidden",
              }}
            >
              {/* Inner shimmer overlay */}
              <div className="chatbot-fab-shimmer" />

              {/* AI Avatar face */}
              <div style={{
                position: "relative",
                zIndex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                height: "100%",
              }}>
                {/* Robot face */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "2px",
                }}>
                  {/* Left eye */}
                  <div className="chatbot-eye" style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "white",
                    boxShadow: "0 0 8px rgba(255,255,255,0.8)",
                  }} />
                  {/* Right eye */}
                  <div className="chatbot-eye" style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "white",
                    boxShadow: "0 0 8px rgba(255,255,255,0.8)",
                    animationDelay: "0.15s",
                  }} />
                </div>
                {/* Mouth / smile */}
                <div style={{
                  width: "14px",
                  height: "7px",
                  borderBottom: "2.5px solid rgba(255,255,255,0.9)",
                  borderLeft: "2.5px solid rgba(255,255,255,0.9)",
                  borderRight: "2.5px solid rgba(255,255,255,0.9)",
                  borderRadius: "0 0 10px 10px",
                  borderTop: "none",
                  marginTop: "1px",
                }} />
              </div>

              {/* Antenna */}
              <div style={{
                position: "absolute",
                top: "4px",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}>
                <div className="chatbot-antenna-dot" style={{
                  width: "5px",
                  height: "5px",
                  borderRadius: "50%",
                  background: "#67e8f9",
                  boxShadow: "0 0 6px #67e8f9",
                }} />
                <div style={{
                  width: "1.5px",
                  height: "6px",
                  background: "rgba(255,255,255,0.5)",
                }} />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── Animations ── */}
      <style>{`
        @keyframes chatbotBounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }

        /* Tooltip slide-in + gentle float */
        .chatbot-tooltip {
          animation: tooltipSlideIn 0.6s 1s cubic-bezier(0.16, 1, 0.3, 1) both,
                     tooltipFloat 3s 1.6s ease-in-out infinite;
        }
        @keyframes tooltipSlideIn {
          from { opacity: 0; transform: translateX(20px) scale(0.9); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes tooltipFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }

        /* Ping ring — expanding pulse */
        .chatbot-ping-ring {
          position: absolute;
          inset: -6px;
          border-radius: 26px;
          border: 2px solid rgba(139, 92, 246, 0.4);
          animation: pingExpand 2.5s ease-out infinite;
          z-index: 0;
        }
        @keyframes pingExpand {
          0% { transform: scale(0.95); opacity: 0.8; }
          70% { transform: scale(1.2); opacity: 0; }
          100% { transform: scale(1.2); opacity: 0; }
        }

        /* Orbital ring with dots */
        .chatbot-orbit-ring {
          position: absolute;
          inset: -10px;
          border-radius: 50%;
          animation: orbitSpin 8s linear infinite;
          z-index: 0;
          pointer-events: none;
        }
        @keyframes orbitSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .chatbot-orbit-dot {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #818cf8;
          box-shadow: 0 0 8px rgba(129, 140, 248, 0.7);
          top: 50%;
          left: -3px;
          margin-top: -3px;
        }
        .chatbot-orbit-dot-2 {
          left: auto;
          right: -3px;
          background: #c084fc;
          box-shadow: 0 0 8px rgba(192, 132, 252, 0.7);
        }

        /* Sparkle particles */
        .chatbot-sparkle {
          position: absolute;
          font-size: 10px;
          z-index: 0;
          pointer-events: none;
          color: #fbbf24;
        }
        .chatbot-sparkle-1 {
          top: -2px;
          right: -4px;
          animation: sparkleFloat 3s 0.5s ease-in-out infinite;
        }
        .chatbot-sparkle-2 {
          bottom: 4px;
          left: -6px;
          animation: sparkleFloat 3.5s 1.2s ease-in-out infinite;
          color: #a78bfa;
        }
        .chatbot-sparkle-3 {
          top: 10px;
          left: -8px;
          animation: sparkleFloat 2.8s 0.2s ease-in-out infinite;
          font-size: 9px;
          color: #67e8f9;
        }
        @keyframes sparkleFloat {
          0%, 100% { opacity: 0; transform: translateY(0) scale(0.6); }
          20% { opacity: 1; transform: translateY(-4px) scale(1); }
          80% { opacity: 1; transform: translateY(-8px) scale(0.9); }
          100% { opacity: 0; transform: translateY(-12px) scale(0.5); }
        }

        /* FAB hover & idle animation */
        #chatbot-fab {
          animation: fabBreath 4s ease-in-out infinite;
          box-shadow: 0 8px 32px rgba(99,102,241,0.45), 0 0 0 0 rgba(139,92,246,0.3);
        }
        @keyframes fabBreath {
          0%, 100% {
            box-shadow: 0 8px 28px rgba(99,102,241,0.4), 0 0 0 0 rgba(139,92,246,0.15);
            transform: translateY(0);
          }
          50% {
            box-shadow: 0 12px 40px rgba(99,102,241,0.55), 0 0 0 6px rgba(139,92,246,0.08);
            transform: translateY(-3px);
          }
        }
        #chatbot-fab:hover {
          animation: none;
          transform: scale(1.1) translateY(-2px) !important;
          box-shadow: 0 14px 44px rgba(99,102,241,0.55), 0 0 0 6px rgba(139,92,246,0.12) !important;
          border-color: rgba(255,255,255,0.4) !important;
        }
        #chatbot-fab:active {
          transform: scale(0.95) !important;
        }

        /* Shimmer sweep across the button */
        .chatbot-fab-shimmer {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            105deg,
            transparent 40%,
            rgba(255,255,255,0.18) 45%,
            rgba(255,255,255,0.25) 50%,
            rgba(255,255,255,0.18) 55%,
            transparent 60%
          );
          animation: shimmerSweep 4s 2s ease-in-out infinite;
          border-radius: inherit;
          z-index: 0;
        }
        @keyframes shimmerSweep {
          0% { transform: translateX(-120%); }
          30% { transform: translateX(120%); }
          100% { transform: translateX(120%); }
        }

        /* Eye blink */
        .chatbot-eye {
          animation: eyeBlink 4s ease-in-out infinite;
        }
        @keyframes eyeBlink {
          0%, 42%, 46%, 100% { transform: scaleY(1); }
          44% { transform: scaleY(0.1); }
        }

        /* Antenna glow */
        .chatbot-antenna-dot {
          animation: antennaGlow 2s ease-in-out infinite;
        }
        @keyframes antennaGlow {
          0%, 100% { opacity: 0.6; box-shadow: 0 0 4px #67e8f9; }
          50% { opacity: 1; box-shadow: 0 0 10px #67e8f9, 0 0 20px rgba(103,232,249,0.3); }
        }
      `}</style>
    </>
  );
}

