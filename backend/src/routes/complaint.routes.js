// const router = require("express").Router();
// const { createComplaint } = require("../controllers/complaint.controller");
// const { updateStatus } = require("../controllers/complaint.controller");

// router.patch("/:id/status", updateStatus);
// router.post("/", createComplaint);

// module.exports = router;


// comment 2
// const router = require("express").Router();
// const auth = require("../middleware/auth.middleware");
// const {
//   createComplaint,
//   updateStatus,
// } = require("../controllers/complaint.controller");

// router.post("/", auth, createComplaint);
// router.patch("/:id/status", auth, updateStatus);

// module.exports = router;

const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");
const {
  createComplaint,
  updateStatus
} = require("../controllers/complaint.controller");

router.post("/", auth, upload.single("image"), createComplaint);
router.patch("/:id", auth, updateStatus);

module.exports = router;

