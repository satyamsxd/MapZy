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
    const email = decoded.email || null;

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
        profile?.name || null,
        profile?.phone || null,
        profile?.pincode || null,
        role === "ADMIN" ? true : false
      ]
    );

    const user = result.rows[0];

    // 3️⃣ Issue backend JWT
    const backendToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token: backendToken, user });
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: "Auth failed" });
  }
};
