const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");
const {
  createComplaint,
  updateStatus,
  getComplaints
} = require("../controllers/complaint.controller");

// GET all complaints
router.get("/", auth, getComplaints);

// CREATE new complaint
router.post("/", auth, upload.single("image"), createComplaint);

// ✅ UPDATE complaint status - MAIN ENDPOINT
router.patch("/:id", auth, updateStatus);

// ✅ KEEP the old endpoint for compatibility (optional)
router.patch("/:id/status", auth, updateStatus);

module.exports = router;