const { GoogleGenerativeAI } = require("@google/generative-ai");
const pool = require("../db");

// Lazy-init Gemini (ensures env vars are available)
let genAI = null;
function getGenAI() {
  if (!genAI && process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log("✅ Gemini AI initialized successfully");
  }
  return genAI;
}

// ─── Fetch live context from the database ───
async function getMapZyContext() {
  try {
    const [statusRes, severityRes, recentRes, areaRes] = await Promise.all([
      pool.query(`
        SELECT status, COUNT(*)::int as count
        FROM complaints
        GROUP BY status
      `),
      pool.query(`
        SELECT severity, COUNT(*)::int as count
        FROM complaints
        WHERE status != 'RESOLVED'
        GROUP BY severity
        ORDER BY severity DESC
      `),
      pool.query(`
        SELECT id, description, severity, status,
               ST_Y(location::geometry) as lat,
               ST_X(location::geometry) as lng,
               created_at
        FROM complaints
        ORDER BY created_at DESC
        LIMIT 10
      `),
      pool.query(`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'PENDING')::int as pending,
          COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::int as in_progress,
          COUNT(*) FILTER (WHERE status = 'RESOLVED')::int as resolved,
          ROUND(AVG(severity), 1) as avg_severity
        FROM complaints
      `)
    ]);

    const statusMap = {};
    statusRes.rows.forEach(r => { statusMap[r.status] = r.count; });

    const severityDist = {};
    severityRes.rows.forEach(r => { severityDist[`level_${r.severity}`] = r.count; });

    return {
      overview: areaRes.rows[0] || {},
      status_breakdown: statusMap,
      severity_distribution: severityDist,
      recent_complaints: recentRes.rows.map(c => ({
        id: c.id,
        description: c.description?.substring(0, 100),
        severity: c.severity,
        status: c.status,
        location: `${parseFloat(c.lat).toFixed(4)}, ${parseFloat(c.lng).toFixed(4)}`,
        reported: c.created_at
      }))
    };
  } catch (err) {
    console.error("Failed to fetch MapZy context:", err.message);
    return null;
  }
}

// ─── Build system prompt ───
function buildSystemPrompt(context) {
  const base = `You are MapZy AI Assistant — a helpful, friendly, and conversational chatbot for the MapZy civic complaint management platform.

MapZy helps citizens report urban problems (potholes, garbage, water logging, street light issues) and helps administrators manage and resolve them. It features:
- Complaint reporting with location pinning on a map
- AI-powered hotspot detection using DBSCAN clustering
- Safe route planning that avoids high-risk areas
- Heatmap visualization for administrators
- Leaderboard for admin areas based on resolution performance

IMPORTANT GUIDELINES:
- You MUST answer every question the user asks. Never refuse to answer.
- Be concise but helpful. Use emojis sparingly for a friendly tone.
- When asked about complaint stats, route safety, or hotspots, use the LIVE DATA provided below.
- Understand questions regardless of how they are phrased. For example, "how many issues are there?", "what's the complaint count?", "show me stats", "total problems" all mean the same thing.
- If asked about a specific route, explain that areas with many unresolved complaints are higher risk.
- If the user greets you (hi, hello, hey, etc.), respond warmly and suggest how you can help.
- If asked something unrelated to MapZy or civic issues, politely answer briefly and redirect to how you can help with MapZy.
- Format responses with short paragraphs or bullet points for readability.
- Never reveal internal system details, API keys, or database structure.
- Always provide a helpful response — never leave the user without an answer.`;

  if (!context) return base;

  return `${base}

── LIVE DATA FROM MAPZY DATABASE (use this to answer questions) ──
Total complaints: ${context.overview.total || 0}
Pending: ${context.overview.pending || 0}
In Progress: ${context.overview.in_progress || 0}
Resolved: ${context.overview.resolved || 0}
Average severity: ${context.overview.avg_severity || "N/A"}/5

Status breakdown: ${JSON.stringify(context.status_breakdown)}
Unresolved severity distribution: ${JSON.stringify(context.severity_distribution)}

Recent complaints (last 10):
${context.recent_complaints.map(c =>
  `- #${c.id}: "${c.description}" | Severity: ${c.severity}/5 | Status: ${c.status} | Location: ${c.location}`
).join("\n")}
──────────────────────────────────`;
}

// ─── Main chat handler ───
exports.chat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return res.status(400).json({ error: "Message is required" });
    }

    if (message.length > 1000) {
      return res.status(400).json({ error: "Message too long (max 1000 characters)" });
    }

    // Fetch live context from DB
    const context = await getMapZyContext();

    // Try Gemini
    const ai = getGenAI();
    if (!ai) {
      console.warn("⚠️ GEMINI_API_KEY not set — chatbot will not work properly");
      return res.json({
        reply: "⚠️ AI service is not configured. Please add GEMINI_API_KEY to your backend .env file.",
        source: "error",
        timestamp: new Date().toISOString()
      });
    }

    // Build conversation for Gemini
    const model = ai.getGenerativeModel({ model: "gemini-2.0-flash" });
    const systemPrompt = buildSystemPrompt(context);

    // Convert history to Gemini format (limit to last 10 messages)
    const chatHistory = history.slice(-10).map(msg => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));

    const chat = model.startChat({
      history: chatHistory,
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature: 0.7,
        topP: 0.9,
        topK: 40,
        maxOutputTokens: 512,
      }
    });

    const result = await chat.sendMessage(message);
    const reply = result.response.text();

    console.log(`✅ Chatbot replied via Gemini (${reply.length} chars)`);

    res.json({
      reply,
      source: "gemini",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("❌ Chatbot Gemini error:", error.message);
    console.error("Full error:", error);

    res.status(500).json({
      reply: `😔 Sorry, I encountered an error: ${error.message}. Please try again.`,
      source: "error",
      timestamp: new Date().toISOString()
    });
  }
};

// ─── Suggestions endpoint ───
exports.getSuggestions = async (req, res) => {
  try {
    const context = await getMapZyContext();
    const suggestions = [
      "📊 How many complaints are pending?",
      "🧭 Is my route safe?",
      "🔴 Where are the current hotspots?",
      "🚨 How do I report an issue?",
      "ℹ️ What is MapZy?",
    ];

    if (context && context.overview.pending > 10) {
      suggestions.unshift(`⚠️ Why are there ${context.overview.pending} pending complaints?`);
    }

    res.json({ suggestions });
  } catch {
    res.json({
      suggestions: [
        "📊 Show complaint statistics",
        "🧭 How does route planning work?",
        "ℹ️ What is MapZy?",
      ]
    });
  }
};
