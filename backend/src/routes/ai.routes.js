const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const { clusterComplaints } = require("../controllers/ai.controller");

// AI clustering endpoint (admins only)
router.post("/cluster", auth, clusterComplaints);

module.exports = router;