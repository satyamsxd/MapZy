const express = require("express");
const router = express.Router();
const { firebaseLogin } = require("../controllers/auth.controller");

router.post("/firebase-login", firebaseLogin);

module.exports = router;
