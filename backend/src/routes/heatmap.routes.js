const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const pool = require("../db");

// GET heatmap data — returns complaint points for the map
router.get("/data", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.lat, c.lng, c.severity, c.status, c.description,
             c.created_at, u.full_name as user_name
      FROM complaints c
      LEFT JOIN users u ON c.user_id = u.id
      ORDER BY c.created_at DESC
      LIMIT 5000
    `);
    res.json({ type: "points", data: result.rows, total: result.rows.length });
  } catch (err) {
    console.error("Heatmap data error:", err);
    res.status(500).json({ error: "Failed to fetch heatmap data" });
  }
});

// GET heatmap grid — aggregated grid data
router.get("/grid", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        ROUND(CAST(c.lat AS numeric), 2) as grid_lat,
        ROUND(CAST(c.lng AS numeric), 2) as grid_lng,
        COUNT(*) as count,
        AVG(c.severity) as avg_severity,
        MAX(c.severity) as max_severity
      FROM complaints c
      GROUP BY ROUND(CAST(c.lat AS numeric), 2), ROUND(CAST(c.lng AS numeric), 2)
      ORDER BY count DESC
      LIMIT 500
    `);
    res.json({ type: "grid", data: result.rows, total: result.rows.length });
  } catch (err) {
    console.error("Heatmap grid error:", err);
    res.status(500).json({ error: "Failed to fetch heatmap grid" });
  }
});

// GET heatmap clusters (simple server-side clustering)
router.get("/clusters", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.lat, c.lng, c.severity
      FROM complaints c
      WHERE c.status != 'RESOLVED'
      LIMIT 5000
    `);

    // Simple grid-based clustering
    const gridSize = 0.05;
    const gridMap = new Map();

    result.rows.forEach((pt) => {
      const key = `${Math.floor(pt.lat / gridSize)}_${Math.floor(pt.lng / gridSize)}`;
      if (!gridMap.has(key)) gridMap.set(key, { points: [], totalSeverity: 0 });
      const grid = gridMap.get(key);
      grid.points.push(pt);
      grid.totalSeverity += pt.severity;
    });

    const clusters = [];
    let id = 0;
    for (const [, grid] of gridMap.entries()) {
      if (grid.points.length >= 2) {
        const cLat = grid.points.reduce((s, p) => s + p.lat, 0) / grid.points.length;
        const cLng = grid.points.reduce((s, p) => s + p.lng, 0) / grid.points.length;
        const avgSev = grid.totalSeverity / grid.points.length;
        clusters.push({
          cluster_id: id++,
          center: { lat: cLat, lng: cLng },
          total_complaints: grid.points.length,
          avg_severity: avgSev,
          is_hotspot: grid.points.length >= 5 || avgSev >= 4,
          priority_level: Math.min(grid.points.length * 10 + avgSev * 10, 100),
        });
      }
    }

    res.json({ clusters, hotspots: clusters.filter((c) => c.is_hotspot) });
  } catch (err) {
    console.error("Heatmap clusters error:", err);
    res.status(500).json({ error: "Failed to fetch clusters" });
  }
});

// GET heatmap stats
router.get("/stats", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_complaints,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'RESOLVED' THEN 1 END) as resolved,
        COUNT(CASE WHEN severity >= 4 THEN 1 END) as high_priority,
        AVG(severity) as avg_severity
      FROM complaints
    `);
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Heatmap stats error:", err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

// GET heatmap updates (polling fallback)
router.get("/updates", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.lat, c.lng, c.severity, c.status
      FROM complaints c
      WHERE c.created_at > NOW() - INTERVAL '1 hour'
      ORDER BY c.created_at DESC
      LIMIT 50
    `);
    res.json({ updates: result.rows, count: result.rows.length });
  } catch (err) {
    console.error("Heatmap updates error:", err);
    res.status(500).json({ error: "Failed to fetch updates" });
  }
});

module.exports = router;