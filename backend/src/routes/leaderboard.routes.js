const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");

// Try to load the simple controller first
let leaderboardController;
try {
  leaderboardController = require("../controllers/leaderboard.simple.controller");
  console.log("Using simple leaderboard controller");
} catch (error) {
  console.log("Falling back to demo leaderboard");
  // Create a minimal controller if file doesn't exist
  leaderboardController = {
    getSimpleLeaderboard: (req, res) => {
      const demoData = {
        period: req.query.period || 'monthly',
        period_start: new Date().toISOString(),
        period_end: new Date().toISOString(),
        area_type: req.query.area_type || 'city',
        statistics: {
          total_areas: 7,
          total_complaints: 987,
          total_resolved: 832,
          avg_score: 78.5
        },
        leaderboard: [
          { rank: 1, area_name: "South Delhi", performance_score: 94.5, total_complaints: 245, resolved_complaints: 235, pending_complaints: 10, resolution_rate: 95.9, avg_resolution_hours: 18.5, performance_category: "🏆 Excellent" },
          { rank: 2, area_name: "Central Delhi", performance_score: 88.2, total_complaints: 198, resolved_complaints: 184, pending_complaints: 14, resolution_rate: 92.9, avg_resolution_hours: 22.3, performance_category: "👍 Good" },
          { rank: 3, area_name: "West Delhi", performance_score: 82.7, total_complaints: 176, resolved_complaints: 162, pending_complaints: 14, resolution_rate: 92.0, avg_resolution_hours: 26.8, performance_category: "👍 Good" },
          { rank: 4, area_name: "North Delhi", performance_score: 76.4, total_complaints: 154, resolved_complaints: 138, pending_complaints: 16, resolution_rate: 89.6, avg_resolution_hours: 31.2, performance_category: "👍 Good" },
          { rank: 5, area_name: "East Delhi", performance_score: 71.8, total_complaints: 132, resolved_complaints: 116, pending_complaints: 16, resolution_rate: 87.9, avg_resolution_hours: 35.7, performance_category: "⚠️ Needs Improvement" },
          { rank: 6, area_name: "New Delhi", performance_score: 65.3, total_complaints: 98, resolved_complaints: 82, pending_complaints: 16, resolution_rate: 83.7, avg_resolution_hours: 42.1, performance_category: "⚠️ Needs Improvement" },
          { rank: 7, area_name: "Dwarka", performance_score: 58.9, total_complaints: 76, resolved_complaints: 60, pending_complaints: 16, resolution_rate: 78.9, avg_resolution_hours: 48.5, performance_category: "🚨 Critical Attention Needed" },
        ],
        last_updated: new Date().toISOString(),
        note: "Demo data - database setup required for real data"
      };
      res.json(demoData);
    },
    getMyAreaPerformanceSimple: (req, res) => {
      res.json({
        area: { area_name: 'Demo Admin Area', area_type: 'city', population: 1000000 },
        performance: {
          total_complaints: 150,
          resolved_complaints: 120,
          pending_complaints: 30,
          high_priority_complaints: 25,
          avg_resolution_hours: 36.5,
          resolution_rate: 80.0
        },
        rank: {
          area_name: 'Demo Admin Area',
          performance_score: 78.5,
          rank: 4,
          total_areas: 7
        },
        note: "Demo data - setup admin_area_id for real data"
      });
    }
  };
}

// Get leaderboard
router.get("/", auth, leaderboardController.getSimpleLeaderboard);

// Get admin's own area performance
router.get("/my-area", auth, leaderboardController.getMyAreaPerformanceSimple);

// Update leaderboard (placeholder)
router.post("/update", auth, (req, res) => {
  res.json({ 
    success: true, 
    message: 'Leaderboard update not implemented in simple version',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;