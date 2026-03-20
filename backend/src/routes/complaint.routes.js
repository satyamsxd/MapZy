const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");
const {
  createComplaint,
  updateStatus,
  getComplaints,
  bulkUpdateStatus,
  exportCsv,
  addResolutionNotes,
} = require("../controllers/complaint.controller");

// GET all complaints
router.get("/", auth, getComplaints);

// EXPORT CSV report
router.get("/export/csv", auth, exportCsv);

// CREATE new complaint
router.post("/", auth, upload.single("image"), createComplaint);

// BULK UPDATE status
router.patch("/bulk-update", auth, bulkUpdateStatus);

// UPDATE complaint status
router.patch("/:id", auth, updateStatus);

// UPDATE complaint status (alias)
router.patch("/:id/status", auth, updateStatus);

// ADD resolution notes
router.post("/:id/notes", auth, addResolutionNotes);

module.exports = router;