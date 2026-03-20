const pool = require("../db");
const { emitNewComplaint } = require("../../socket");
const fs = require("fs");
const path = require("path");
console.log("Complaint controller loaded");
console.log("Pool connection test:", pool ? "Connected" : "Not connected");
pool.query('SELECT NOW()')
  .then(() => console.log("Database connection successful"))
  .catch(err => console.error("Database connection failed:", err));
// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/* =========================
   CREATE COMPLAINT (FIXED)
========================= */
exports.createComplaint = async (req, res) => {
  try {
    // With multer, req.body contains text fields, req.file contains the image
    const { description, severity, lat, lng } = req.body;
    
    // 🔐 Get user from auth middleware (should be attached by auth.middleware)
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!lat || !lng || !severity || !description) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Handle image upload
    let imageUrl = null;
    if (req.file) {
      // Generate unique filename
      const fileExt = path.extname(req.file.originalname);
      const fileName = `complaint_${Date.now()}${fileExt}`;
      const filePath = path.join(uploadDir, fileName);
      
      // Save file
      fs.writeFileSync(filePath, req.file.buffer);
      imageUrl = `/uploads/${fileName}`;
    }

    // Insert into database with ALL required fields including user_id
    const result = await pool.query(
      `
      INSERT INTO complaints 
        (user_id, description, severity, image_url, status, location)
      VALUES 
        ($1, $2, $3, $4, 'PENDING',
         ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography)
      RETURNING *
      `,
      [
        userId,           // user_id (from auth)
        description,      // description
        parseInt(severity), // severity (1-5)
        imageUrl,         // image_url (can be null)
        parseFloat(lng),  // longitude (X coordinate)
        parseFloat(lat)   // latitude (Y coordinate)
      ]
    );

    const newComplaint = result.rows[0];

    // 🔥 Emit real-time update to admins
    emitNewComplaint({
      type: "NEW_COMPLAINT",
      payload: {
        id: newComplaint.id,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        severity: parseInt(severity),
        description: description,
        status: 'PENDING'
      },
    });

    res.status(201).json(newComplaint);
  } catch (err) {
    console.error("CREATE COMPLAINT ERROR:", err);
    
    // Handle specific database errors
    if (err.code === '23503') { // Foreign key violation
      return res.status(400).json({ message: "Invalid user ID" });
    }
    if (err.code === '23514') { // Check constraint violation
      return res.status(400).json({ message: "Severity must be between 1 and 5" });
    }
    
    res.status(500).json({ message: "Complaint submission failed" });
  }
};

/* =========================
   UPDATE STATUS
========================= */
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    console.log("UPDATE STATUS: Complaint", id, "->", status);
    console.log("User making request:", req.user);
    
    // Validate status
    if (!['PENDING', 'IN_PROGRESS', 'RESOLVED'].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }
    
    // Check if complaint exists first
    const checkQuery = await pool.query(
      'SELECT * FROM complaints WHERE id = $1',
      [id]
    );
    
    if (checkQuery.rows.length === 0) {
      return res.status(404).json({ message: "Complaint not found" });
    }
    
    console.log("Found complaint:", checkQuery.rows[0]);
    
    // SIMPLE UPDATE - Don't try to set updated_at manually
    const updateQuery = `
      UPDATE complaints 
      SET status = $1 
      WHERE id = $2 
      RETURNING 
        id, 
        description, 
        severity, 
        image_url,
        status,
        created_at,
        ST_X(location::geometry) as lng,
        ST_Y(location::geometry) as lat
    `;
    
    console.log("Executing query:", updateQuery);
    
    const result = await pool.query(updateQuery, [status, id]);
    
    const updated = result.rows[0];
    console.log("Update successful:", updated);
    
    // Emit real-time update
    emitNewComplaint({
      type: "STATUS_UPDATE",
      payload: updated,
    });
    
    res.json(updated);
    
  } catch (err) {
    console.error("UPDATE STATUS ERROR:", err);
    console.error("Error details:", {
      message: err.message,
      code: err.code,
      detail: err.detail,
      stack: err.stack
    });
    
    // Send detailed error in development
    const errorResponse = {
      message: "Failed to update status",
      error: err.message
    };
    
    if (process.env.NODE_ENV === 'development') {
      errorResponse.details = {
        code: err.code,
        detail: err.detail,
        query: err.query,
        parameters: err.parameters
      };
    }
    
    res.status(500).json(errorResponse);
  }
};

/* =========================
   GET COMPLAINTS (NEW - for listing)
========================= */
exports.getComplaints = async (req, res) => {
  try {
    const { status, severity, limit = 50 } = req.query;
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    
    let query = `
      SELECT 
        c.*,
        ST_X(c.location::geometry) as lng,
        ST_Y(c.location::geometry) as lat,
        u.full_name as user_name,
        u.email as user_email
      FROM complaints c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;
    
    // Filter by status
    if (status) {
      query += ` AND c.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }
    
    // Filter by severity
    if (severity) {
      query += ` AND c.severity = $${paramCount}`;
      params.push(parseInt(severity));
      paramCount++;
    }
    
    // For citizens, only show their own complaints
    if (userRole === 'CITIZEN' && userId) {
      query += ` AND c.user_id = $${paramCount}`;
      params.push(userId);
      paramCount++;
    }
    
    // For admins, show all (or filter by jurisdiction later)
    
    query += ` ORDER BY c.created_at DESC LIMIT $${paramCount}`;
    params.push(parseInt(limit));
    
    const result = await pool.query(query, params);
    
    res.json(result.rows);
  } catch (err) {
    console.error("GET COMPLAINTS ERROR:", err);
    res.status(500).json({ message: "Failed to fetch complaints" });
  }
};

/* =========================
   BULK UPDATE STATUS
========================= */
exports.bulkUpdateStatus = async (req, res) => {
  try {
    const { fromStatus, toStatus } = req.body;

    if (!fromStatus || !toStatus) {
      return res.status(400).json({ message: "fromStatus and toStatus are required" });
    }

    const validStatuses = ["PENDING", "IN_PROGRESS", "RESOLVED"];
    if (!validStatuses.includes(fromStatus) || !validStatuses.includes(toStatus)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const result = await pool.query(
      `UPDATE complaints SET status = $1, updated_at = NOW() WHERE status = $2 RETURNING id`,
      [toStatus, fromStatus]
    );

    res.json({
      message: `Updated ${result.rowCount} complaints from ${fromStatus} to ${toStatus}`,
      count: result.rowCount,
      ids: result.rows.map(r => r.id),
    });
  } catch (err) {
    console.error("BULK UPDATE ERROR:", err);
    res.status(500).json({ message: "Bulk update failed" });
  }
};

/* =========================
   EXPORT CSV REPORT
========================= */
exports.exportCsv = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.description,
        c.severity,
        c.status,
        ST_Y(c.location::geometry) as lat,
        ST_X(c.location::geometry) as lng,
        c.created_at,
        c.updated_at,
        c.image_url,
        u.full_name as reported_by,
        u.email as reporter_email
      FROM complaints c
      LEFT JOIN users u ON c.user_id = u.id
      ORDER BY c.created_at DESC
    `);

    const rows = result.rows;

    // Build CSV
    const headers = ["ID","Description","Severity","Status","Latitude","Longitude","Created At","Updated At","Image","Reported By","Email"];
    const csvLines = [headers.join(",")];

    rows.forEach(r => {
      const line = [
        r.id,
        `"${(r.description || "").replace(/"/g, '""')}"`,
        r.severity,
        r.status,
        r.lat,
        r.lng,
        r.created_at,
        r.updated_at || "",
        r.image_url || "",
        `"${(r.reported_by || "").replace(/"/g, '""')}"`,
        r.reporter_email || "",
      ].join(",");
      csvLines.push(line);
    });

    const csv = csvLines.join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=mapzy_complaints_${Date.now()}.csv`);
    res.send(csv);
  } catch (err) {
    console.error("CSV EXPORT ERROR:", err);
    res.status(500).json({ message: "Export failed" });
  }
};

/* =========================
   ADD RESOLUTION NOTES
========================= */
exports.addResolutionNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    if (!notes || !notes.trim()) {
      return res.status(400).json({ message: "Notes cannot be empty" });
    }

    const result = await pool.query(
      `UPDATE complaints
       SET resolution_notes = COALESCE(resolution_notes, '') || $1 || E'\n',
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [notes.trim(), id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("ADD NOTES ERROR:", err);
    res.status(500).json({ message: "Failed to add notes" });
  }
};