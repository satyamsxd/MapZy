const admin = require("../firebaseAdmin");
const pool = require("../db");
const jwt = require("jsonwebtoken");

exports.firebaseAuth = async (req, res) => {
  const { token, role, profile } = req.body;

  if (!token || !role) {
    return res.status(400).json({ message: "Missing data" });
  }

  try {
    // 1️⃣ Verify Firebase
    const decoded = await admin.auth().verifyIdToken(token);

    const firebase_uid = decoded.uid;
    const email = decoded.email || `${firebase_uid}@firebase.mapzy.com`;

    // 2️⃣ Upsert user
    const result = await pool.query(
      `
      INSERT INTO users (firebase_uid, role, email, full_name, phone, pincode, is_verified)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (firebase_uid)
      DO UPDATE SET role = EXCLUDED.role
      RETURNING *
      `,
      [
        firebase_uid,
        role,
        email,
        profile?.name || "Google User",
        profile?.phone || null,
        profile?.pincode || null,
        role === "ADMIN" ? true : false
      ]
    );

    const user = result.rows[0];

    // 3️⃣ Issue backend JWT
    const secret = process.env.JWT_SECRET || "fallback_mapzy_super_secret";
    const backendToken = jwt.sign(
      { userId: user.id, role: user.role },
      secret,
      { expiresIn: "7d" }
    );

    res.json({ token: backendToken, user });
  } catch (err) {
    console.error("Auth error:", err.code || err.message, err.stack?.split("\n")[1]);
    if (err.code === "auth/id-token-expired") {
      return res.status(401).json({ message: "Token expired, please sign in again" });
    }
    if (err.code?.startsWith("auth/")) {
      return res.status(401).json({ message: "Firebase verification failed: " + err.code });
    }
    res.status(401).json({ message: "Auth failed: " + (err.message || "Unknown error") });
  }
};
