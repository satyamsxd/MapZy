const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const heatmapController = require("../controllers/heatmap.controller");

// Get heatmap data with bounding box and zoom level
router.get("/data", auth, heatmapController.getHeatmapData);

// Get heatmap grid data (optimized for large datasets)
router.get("/grid", auth, heatmapController.getHeatmapGrid);

// Get heatmap clusters (AI-powered)
router.get("/clusters", auth, heatmapController.getHeatmapClusters);

// Get heatmap statistics
router.get("/stats", auth, heatmapController.getHeatmapStats);

// Get real-time heatmap updates (WebSocket alternative)
router.get("/updates", auth, heatmapController.getHeatmapUpdates);

module.exports = router;