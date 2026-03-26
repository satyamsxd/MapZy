const { GoogleGenerativeAI } = require("@google/generative-ai");
const axios = require("axios");
const pool = require("../db");

// ═══════════════════════════════════════════════════════
//  MULTI-PROVIDER AI SYSTEM — Auto-rotates on quota errors
// ═══════════════════════════════════════════════════════

// Track which providers are temporarily disabled
const providerCooldowns = {};
const COOLDOWN_MS = 60 * 1000; // 1 minute cooldown after quota error

// Lazy-init Gemini
let genAI = null;
function getGenAI() {
  if (!genAI && process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
}

// Check if a provider is on cooldown
function isOnCooldown(provider) {
  const cooldownUntil = providerCooldowns[provider];
  if (!cooldownUntil) return false;
  if (Date.now() > cooldownUntil) {
    delete providerCooldowns[provider];
    return false;
  }
  return true;
}

// Mark a provider as rate-limited
function setCooldown(provider, durationMs = COOLDOWN_MS) {
  providerCooldowns[provider] = Date.now() + durationMs;
  console.log(`⏳ ${provider} on cooldown for ${durationMs / 1000}s`);
}

// ─── Provider 1: Google Gemini ───
async function callGemini(prompt) {
  const ai = getGenAI();
  if (!ai) throw new Error("GEMINI_API_KEY not configured");

  const model = ai.getGenerativeModel({ model: "gemini-2.0-flash" });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

// ─── Provider 2: Groq (free tier — llama/mixtral) ───
async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not configured");

  const res = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 512,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: 20000,
    }
  );

  return res.data.choices[0].message.content;
}

// ─── Provider 3: OpenAI ───
async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

  const res = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 512,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: 20000,
    }
  );

  return res.data.choices[0].message.content;
}

// ─── Provider 4: xAI Grok ───
async function callGrok(prompt) {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) throw new Error("XAI_API_KEY not configured");

  const res = await axios.post(
    "https://api.x.ai/v1/chat/completions",
    {
      model: "grok-3-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 512,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: 20000,
    }
  );

  return res.data.choices[0].message.content;
}

// ─── Provider rotation — try each one in order ───
const PROVIDERS = [
  { name: "Gemini", call: callGemini, key: "GEMINI_API_KEY" },
  { name: "Groq", call: callGroq, key: "GROQ_API_KEY" },
  { name: "Grok (xAI)", call: callGrok, key: "XAI_API_KEY" },
  { name: "OpenAI", call: callOpenAI, key: "OPENAI_API_KEY" },
];

async function callAIWithRotation(prompt) {
  const errors = [];

  for (const provider of PROVIDERS) {
    // Skip if API key not set
    if (!process.env[provider.key]) continue;

    // Skip if on cooldown
    if (isOnCooldown(provider.name)) {
      console.log(`⏭️ ${provider.name}: on cooldown, skipping`);
      errors.push(`${provider.name}: on cooldown`);
      continue;
    }

    try {
      console.log(`🤖 Trying ${provider.name}...`);
      const reply = await provider.call(prompt);
      console.log(`✅ ${provider.name} replied (${reply.length} chars)`);
      return { reply, provider: provider.name };
    } catch (err) {
      const msg = (err.message || "").toLowerCase();
      // Check both axios format (err.response?.status) and SDK format (err.status)
      const status = err.response?.status || err.status;

      console.warn(`⚠️ ${provider.name} failed [${status}]: ${err.message?.substring(0, 100)}`);

      // Rate limit / quota errors → longer cooldown
      if (status === 429 || msg.includes("quota") || msg.includes("rate limit") || msg.includes("too many requests")) {
        setCooldown(provider.name, 2 * 60 * 1000); // 2 min cooldown
        errors.push(`${provider.name}: quota exceeded`);
      } else if (status === 403 || status === 401) {
        setCooldown(provider.name, 10 * 60 * 1000); // 10 min cooldown for auth errors
        errors.push(`${provider.name}: auth error`);
      } else {
        errors.push(`${provider.name}: ${err.message?.substring(0, 80)}`);
      }

      // ALWAYS continue to next provider on any error
      continue;
    }
  }

  // All providers failed — use smart fallback
  return { reply: null, errors };
}

// ─── Fetch live context from the database ───
async function getMapZyContext() {
  try {
    const [statusRes, severityRes, recentRes, areaRes] = await Promise.all([
      pool.query(`
        SELECT status, COUNT(*)::int as count
        FROM complaints GROUP BY status
      `),
      pool.query(`
        SELECT severity, COUNT(*)::int as count
        FROM complaints WHERE status != 'RESOLVED'
        GROUP BY severity ORDER BY severity DESC
      `),
      pool.query(`
        SELECT id, description, severity, status,
               ST_Y(location::geometry) as lat,
               ST_X(location::geometry) as lng, created_at
        FROM complaints ORDER BY created_at DESC LIMIT 10
      `),
      pool.query(`
        SELECT COUNT(*)::int as total,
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

MapZy helps citizens report urban problems (potholes, garbage, water logging, street light issues) and helps administrators manage and resolve them. Features:
- Complaint reporting with map location pinning
- AI-powered hotspot detection (DBSCAN clustering)
- Safe route planning that avoids high-risk areas
- Heatmap visualization for administrators
- Leaderboard for admin areas

Guidelines:
- Answer EVERY question helpfully regardless of phrasing.
- Use the LIVE DATA below for stats-related questions.
- Be concise, use emojis sparingly. Use bullet points for readability.
- Never reveal API keys, database details, or internal systems.`;

  if (!context) return base;

  return `${base}

── LIVE DATA ──
Total: ${context.overview.total || 0} | Pending: ${context.overview.pending || 0} | In Progress: ${context.overview.in_progress || 0} | Resolved: ${context.overview.resolved || 0} | Avg Severity: ${context.overview.avg_severity || "N/A"}/5
Status: ${JSON.stringify(context.status_breakdown)}
Severity dist: ${JSON.stringify(context.severity_distribution)}
Recent:
${context.recent_complaints.map(c =>
  `- #${c.id}: "${c.description}" | Sev:${c.severity}/5 | ${c.status} | ${c.location}`
).join("\n")}
────────────`;
}

// ─── Smart fallback (no AI needed) ───
function getSmartFallback(message, context) {
  const lower = message.toLowerCase();
  const o = context?.overview || {};

  // Complaint stats
  if (/complaint|issue|problem|stat|count|how many|total|number|pending|progress|resolved|left|remaining|status/i.test(lower)) {
    if (context) {
      return `📊 **Live Complaint Statistics:**\n\n` +
        `| Status | Count |\n|--------|-------|\n` +
        `| 📋 Total | **${o.total || 0}** |\n` +
        `| ⏳ Pending | **${o.pending || 0}** |\n` +
        `| 🔧 In Progress | **${o.in_progress || 0}** |\n` +
        `| ✅ Resolved | **${o.resolved || 0}** |\n` +
        `| 📈 Avg Severity | **${o.avg_severity || "N/A"}/5** |\n\n` +
        `_Data pulled live from MapZy database._\n\n` +
        `_(AI providers are temporarily at capacity — using offline mode)_`;
    }
  }

  if (/route|safe|travel|path|direction|drive|walk|road/i.test(lower)) {
    return `🧭 **Route Safety:**\n\nMapZy's AI route planner analyzes complaint data to find the safest path:\n\n` +
      `1. Select start & end points on the map\n2. AI analyzes complaints near possible routes\n3. Get a **safe route** and a **fast route** with risk scores\n\n` +
      `👉 Use the **"Plan Safe Route"** tab!\n\n_(AI providers at capacity — using offline mode)_`;
  }

  if (/hotspot|cluster|high risk|danger|area|zone/i.test(lower)) {
    return `🔴 **Hotspot Detection:**\n\nMapZy uses DBSCAN machine learning to identify problem hotspots.\n\n` +
      `- **80-100:** Critical — Immediate action\n- **60-79:** High — Address today\n- **40-59:** Medium — This week\n- **0-39:** Low — Monitor\n\n` +
      `Admins can view hotspots in the **AI Analysis** tab.\n\n_(AI providers at capacity — using offline mode)_`;
  }

  if (/report|submit|file|complain|how do i|how to/i.test(lower)) {
    return `🚨 **How to Report:**\n\n1. Go to **Report Issues** tab\n2. **Click on the map** at the problem location\n3. Add description & severity (1-5)\n4. Optionally upload a photo\n5. Submit!\n\n` +
      `💡 Photos improve resolution speed by ~60%.\n\n_(AI providers at capacity — using offline mode)_`;
  }

  if (/hi|hello|hey|howdy|sup|what's up|greet/i.test(lower)) {
    return `👋 Hello! I'm the MapZy AI Assistant.\n\nI can help with:\n- 📊 Complaint statistics\n- 🧭 Route safety info\n- 🔴 Hotspot details\n- 🚨 How to report issues\n\nWhat would you like to know?\n\n_(AI providers at capacity — using offline mode)_`;
  }

  if (/mapzy|what is|about|explain|feature/i.test(lower)) {
    return `🗺️ **MapZy** is an AI-powered civic complaint platform.\n\n` +
      `- 🚨 **Report** potholes, garbage, water issues\n- 🧭 **Plan safe routes** avoiding problem areas\n- 🔴 **View hotspots** with AI clustering\n- 📊 **Track progress** of complaints\n\n_(AI providers at capacity — using offline mode)_`;
  }

  // Default
  return `🤖 I can help with:\n\n- 📊 "How many complaints are pending?"\n- 🧭 "Is my route safe?"\n- 🔴 "Where are the hotspots?"\n- 🚨 "How do I report an issue?"\n- ℹ️ "What is MapZy?"\n\n` +
    `${context ? `Quick stats: **${o.total || 0}** total complaints, **${o.pending || 0}** pending.\n\n` : ""}` +
    `_(AI providers at capacity — using offline mode)_`;
}

// ═══════════════════════════════════════════════════════
//  MAIN CHAT HANDLER
// ═══════════════════════════════════════════════════════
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
    const systemPrompt = buildSystemPrompt(context);

    // Build conversation text from history
    let conversationText = "";
    for (const msg of history.slice(-10)) {
      const role = msg.role === "user" ? "User" : "Assistant";
      conversationText += `${role}: ${msg.content}\n\n`;
    }

    const fullPrompt = `${systemPrompt}\n\n` +
      `${conversationText ? `── CONVERSATION ──\n${conversationText}────────\n\n` : ""}` +
      `User: ${message}\n\nRespond helpfully.`;

    // Try AI providers with rotation
    const result = await callAIWithRotation(fullPrompt);

    if (result.reply) {
      return res.json({
        reply: result.reply,
        source: result.provider.toLowerCase(),
        timestamp: new Date().toISOString()
      });
    }

    // All providers failed — use smart fallback with DB data
    console.log("⚠️ All AI providers unavailable, using smart fallback");
    const fallbackReply = getSmartFallback(message, context);

    res.json({
      reply: fallbackReply,
      source: "offline",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("❌ Chatbot error:", error.message);
    res.json({
      reply: `😔 Something went wrong. Please try again.\n\n_Error: ${error.message}_`,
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
