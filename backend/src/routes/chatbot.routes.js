const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const chatbotController = require("../controllers/chatbot.controller");

// POST /api/chatbot/message — Send a message to the AI chatbot
router.post("/message", auth, chatbotController.chat);

// GET /api/chatbot/suggestions — Get contextual quick-reply suggestions
router.get("/suggestions", auth, chatbotController.getSuggestions);

module.exports = router;
