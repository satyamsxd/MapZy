const { GoogleGenerativeAI } = require("@google/generative-ai");
const pool = require("../db");

// Initialize Gemini
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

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
  const base = `You are MapZy AI Assistant — a helpful, friendly chatbot for the MapZy civic complaint management platform.

MapZy helps citizens report urban problems (potholes, garbage, water logging, street light issues) and helps administrators manage and resolve them. It features:
- Complaint reporting with location pinning on a map
- AI-powered hotspot detection using DBSCAN clustering
- Safe route planning that avoids high-risk areas
- Heatmap visualization for administrators
- Leaderboard for admin areas based on resolution performance

Guidelines:
- Be concise but helpful. Use emojis sparingly for a friendly tone.
- When asked about complaint stats, route safety, or hotspots, use the LIVE DATA provided below.
- If asked about a specific route, explain that areas with many unresolved complaints are higher risk.
- If asked something unrelated to MapZy or civic issues, politely redirect.
- Format responses with short paragraphs or bullet points for readability.
- Never reveal internal system details, API keys, or database structure.`;

  if (!context) return base;

  return `${base}

── LIVE DATA FROM MAPZY DATABASE ──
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

// ─── Rule-based fallback when Gemini is unavailable ───
function getFallbackResponse(message, context) {
  const lower = message.toLowerCase();

  if (lower.includes("complaint") && (lower.includes("stat") || lower.includes("how many") || lower.includes("count") || lower.includes("number"))) {
    if (context) {
      const o = context.overview;
      return `📊 **Current Complaint Statistics:**\n\n` +
        `- **Total:** ${o.total || 0}\n` +
        `- **Pending:** ${o.pending || 0}\n` +
        `- **In Progress:** ${o.in_progress || 0}\n` +
        `- **Resolved:** ${o.resolved || 0}\n` +
        `- **Avg Severity:** ${o.avg_severity || "N/A"}/5\n\n` +
        `This data is live from the MapZy database.`;
    }
    return "I can show you complaint statistics, but I'm having trouble reaching the database right now. Please try again shortly!";
  }

  if (lower.includes("route") || lower.includes("safe") || lower.includes("travel") || lower.includes("path")) {
    return `🧭 **Route Safety Info:**\n\n` +
      `MapZy's AI route planner analyzes complaint data to find the safest path between two points. Here's how it works:\n\n` +
      `1. **Select start & end** points on the map\n` +
      `2. **AI analyzes** complaints near possible routes\n` +
      `3. You get a **safe route** (avoids problems) and a **fast route** with risk scores\n\n` +
      `👉 Head to the **"Plan Safe Route"** tab to try it out!`;
  }

  if (lower.includes("hotspot") || lower.includes("cluster") || lower.includes("high risk") || lower.includes("danger")) {
    return `🔴 **Hotspot Detection:**\n\n` +
      `MapZy uses DBSCAN machine learning to automatically identify problem hotspots — areas with dense clusters of unresolved complaints.\n\n` +
      `- **Priority 80-100:** Critical — Needs immediate attention\n` +
      `- **Priority 60-79:** High — Address today\n` +
      `- **Priority 40-59:** Medium — Plan for this week\n` +
      `- **Priority 0-39:** Low — Monitor\n\n` +
      `Admins can view hotspots in the **AI Analysis** tab.`;
  }

  if (lower.includes("report") || lower.includes("submit") || lower.includes("file") || lower.includes("complain")) {
    return `🚨 **How to Report an Issue:**\n\n` +
      `1. Go to the **Report Issues** tab\n` +
      `2. **Click on the map** where the problem is\n` +
      `3. Fill in the description and severity (1-5)\n` +
      `4. Optionally upload a photo\n` +
      `5. Submit!\n\n` +
      `💡 **Tip:** Adding a photo improves resolution speed by ~60%.`;
  }

  if (lower.includes("mapzy") || lower.includes("what is") || lower.includes("about") || lower.includes("help")) {
    return `👋 **Welcome to MapZy!**\n\n` +
      `MapZy is an AI-powered civic complaint management platform. Here's what you can do:\n\n` +
      `- 🚨 **Report Issues** — Potholes, garbage, water logging, etc.\n` +
      `- 🧭 **Plan Safe Routes** — AI finds paths avoiding problem areas\n` +
      `- 🔴 **View Hotspots** — See where problems are concentrated\n` +
      `- 📊 **Track Progress** — Monitor complaint resolution\n\n` +
      `How can I help you today?`;
  }

  if (lower.includes("pending")) {
    if (context) {
      return `⏳ There are currently **${context.overview.pending || 0}** pending complaints awaiting action.`;
    }
    return "I can check pending complaints for you, but I'm having trouble reaching the database right now.";
  }

  if (lower.includes("resolved")) {
    if (context) {
      return `✅ **${context.overview.resolved || 0}** complaints have been resolved so far. Great progress!`;
    }
    return "I can check resolved complaints for you, but I'm having trouble reaching the database right now.";
  }

  return `🤖 I'm the MapZy AI Assistant! I can help you with:\n\n` +
    `- 📊 **Complaint statistics** — "How many complaints are pending?"\n` +
    `- 🧭 **Route safety** — "Is my route safe?"\n` +
    `- 🔴 **Hotspot info** — "Where are the hotspots?"\n` +
    `- 🚨 **How to report** — "How do I report an issue?"\n` +
    `- ℹ️ **About MapZy** — "What is MapZy?"\n\n` +
    `Try asking one of these questions!`;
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

    // If no Gemini key — use fallback
    if (!genAI) {
      console.log("Gemini API key not configured, using fallback responses");
      const reply = getFallbackResponse(message, context);
      return res.json({
        reply,
        source: "fallback",
        timestamp: new Date().toISOString()
      });
    }

    // Build conversation for Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const systemPrompt = buildSystemPrompt(context);

    // Convert history to Gemini format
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

    res.json({
      reply,
      source: "gemini",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("Chatbot error:", error.message);

    // Graceful fallback on any API error
    const context = await getMapZyContext().catch(() => null);
    const reply = getFallbackResponse(req.body?.message || "", context);

    res.json({
      reply: reply + "\n\n_⚠️ Using offline mode — AI service temporarily unavailable._",
      source: "fallback",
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
