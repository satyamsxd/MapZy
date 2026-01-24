const pool = require("../db");
const { emitNewComplaint } = require("../../socket");

/* =========================
   CREATE COMPLAINT
========================= */
// exports.createComplaint = async (req, res) => {
//   try {
//     const { description, severity, lat, lng, imageUrl } = req.body;

//     // 🔐 injected by auth middleware
//     const userId = req.user.userId;

//     const result = await pool.query(
//       `
//       INSERT INTO complaints
//         (user_id, description, severity, image_url, status, location)
//       VALUES
//         ($1, $2, $3, $4, 'PENDING',
//          ST_SetSRID(ST_Point($5, $6), 4326)::geography)
//       RETURNING *
//       `,
//       [
//         userId,
//         description,
//         severity,
//         imageUrl || null,
//         lng, // longitude
//         lat  // latitude
//       ]
//     );

//     const newComplaint = result.rows[0];

//     // 🔥 realtime emit
//     emitNewComplaint({
//       type: "NEW_COMPLAINT",
//       payload: newComplaint,
//     });

//     res.status(201).json(newComplaint);
//   } catch (err) {
//     console.error("CREATE COMPLAINT ERROR:", err);
//     res.status(500).json({ message: "Complaint failed" });
//   }
// };
exports.createComplaint = async (req, res) => {
  try {
    const { lat, lng, severity, description } = req.body;

    if (!lat || !lng || !severity || !description) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const result = await pool.query(
      `
      INSERT INTO complaints
      (description, severity, status, location)
      VALUES (
        $1,
        $2,
        'PENDING',
        ST_SetSRID(ST_Point($3, $4), 4326)::geography
      )
      RETURNING *
      `,
      [description, severity, lng, lat]
    );

    const newComplaint = result.rows[0];

    emitNewComplaint({
      type: "NEW_COMPLAINT",
      payload: newComplaint,
    });

    res.status(201).json(newComplaint);
  } catch (err) {
    console.error("COMPLAINT INSERT ERROR 👉", err);
    res.status(500).json({ message: "Complaint failed" });
  }
};


/* =========================
   UPDATE STATUS
========================= */
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(
      `
      UPDATE complaints
      SET status = $1
      WHERE id = $2
      RETURNING *
      `,
      [status, id]
    );

    const updated = result.rows[0];

    emitNewComplaint({
      type: "STATUS_UPDATE",
      payload: updated,
    });

    res.json(updated);
  } catch (err) {
    console.error("STATUS UPDATE ERROR:", err);
    res.status(500).json({ message: "Status update failed" });
  }
};
