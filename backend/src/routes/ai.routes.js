const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const { 
  clusterComplaints,
  planRoute  // Add this import
} = require("../controllers/ai.controller");

// AI clustering endpoint
router.post("/cluster", auth, clusterComplaints);

// AI route planning endpoint
router.post("/route", auth, planRoute);

module.exports = router;