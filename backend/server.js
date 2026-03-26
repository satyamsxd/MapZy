require("dotenv").config();
const express = require('express');
const cors = require('cors');
const http = require("http");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const hpp = require("hpp");
const { initSocket } = require("./socket");

const app = express();

app.set("trust proxy", 1); // Fixes express-rate-limit warn on Render (behind proxy)

// --- Security Middleware (BEFORE routes) ---
app.use(helmet()); // Secure HTTP headers

// Global Rate Limiting - protect against brute force/DDoS
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // limit each IP to 300 requests per windowMs
  message: "Too many requests from this IP, please try again later."
});
app.use("/api/", limiter); // Apply to all API routes

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    
    const allowed = [
      'http://localhost:5173', 
      'http://127.0.0.1:5173',
      process.env.FRONTEND_URL
    ];
    
    if (allowed.includes(origin) || origin.endsWith('.vercel.app') || origin.endsWith('.onrender.com')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json({ limit: '1mb' })); // Limit body size to prevent payload attacks
app.use(hpp()); // Prevent HTTP Parameter Pollution

// --- Routes ---
app.use("/api/auth", require("./src/routes/auth.routes"));
app.use("/api/complaints", require("./src/routes/complaint.routes"));
app.use("/api/ai", require("./src/routes/ai.routes"));
app.use("/api/leaderboard", require("./src/routes/leaderboard.routes"));
app.use("/api/heatmap", require("./src/routes/heatmap.routes"));
app.use("/api/chatbot", require("./src/routes/chatbot.routes"));

// --- Server + Socket ---
const server = http.createServer(app);
initSocket(server);

server.listen(5001, () => {
  console.log("Server + Socket running on 5001");
});
