const admin = require("../firebaseAdmin");
const pool = require("../db");

exports.firebaseLogin = async (req, res) => {
  const { token, role } = req.body;

  if (!token || !role) {
    return res.status(400).json({ message: "Missing token or role" });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token);

    const email = decoded.email;
    const name = decoded.name || "User";

    const result = await pool.query(
      `INSERT INTO users (name, role, identifier)
       VALUES ($1, $2, $3)
       ON CONFLICT (identifier)
       DO UPDATE SET role = $2
       RETURNING id, name, role`,
      [name, role, email]
    );

    res.json({
      user: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: "Invalid Firebase token" });
  }
};
