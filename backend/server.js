require("dotenv").config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const authRoutes = require("./src/routes/auth.routes");
const app = express();
// Add after other route imports
const leaderboardRoutes = require("./src/routes/leaderboard.routes");
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
// Add to routes
app.use("/api/leaderboard", leaderboardRoutes);
app.use(express.json());
// With this:


// Handle preflight requests
app.use(cors()); // Enables CORS for all routes and methods (including OPTIONS)
app.use("/api/auth", authRoutes);
app.use("/api/complaints", require("./src/routes/complaint.routes"));
app.use("/api/ai", require("./src/routes/ai.routes"));

const http = require("http");
const { initSocket } = require("./socket");

const server = http.createServer(app);
initSocket(server);

server.listen(5001, () => {
  console.log("Server + Socket running on 5001");
});

// Database Connection configuration
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'mapzy',
  password: process.env.DB_PASSWORD || 'satyam4db',
  port: process.env.DB_PORT || 5432,
});

// LOGIN ROUTE
app.post('/api/auth/login', async (req, res) => {
  const { identifier, password, role_type } = req.body;

  try {
    // Check user in database
    // "identifier" Govt ID bhi ho sakta hai aur Email bhi
    const result = await pool.query(
      'SELECT * FROM users WHERE identifier = $1', 
      [identifier]
    );

    const user = result.rows[0];

    // 1. User nahi mila?
    if (!user) {
      return res.status(404).json({ message: "User not found!" });
    }

    // 2. Password galat? (Basic check, encryption baad mein)
    if (user.password !== password) {
      return res.status(401).json({ message: "Invalid credentials!" });
    }

    // 3. Role mismatch? (Agar Citizen tab se Admin login kare)
    // Basic logic: Agar role_type 'CITIZEN' hai toh user.role bhi wahi hona chahiye
    // Agar role_type 'ADMIN' hai toh user.role 'CITIZEN' NAHI hona chahiye
    if (role_type === 'CITIZEN' && user.role !== 'CITIZEN') {
      return res.status(403).json({ message: "Not a Citizen account!" });
    }
    if (role_type === 'ADMIN' && user.role === 'CITIZEN') {
      return res.status(403).json({ message: "Access Denied. Admins only." });
    }

    // 4. Sab sahi hai -> Token do
    const token = jwt.sign(
      { id: user.id, role: user.role }, 
      'secret_key_123', 
      { expiresIn: '1h' }
    );

    res.json({ token, user: { name: user.name, role: user.role } });

  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

