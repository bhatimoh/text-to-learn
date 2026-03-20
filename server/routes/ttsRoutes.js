/**
 * routes/ttsRoutes.js
 * ====================
 * TEXT-TO-SPEECH (TTS) API ROUTES
 *
 * Defines HTTP endpoints for Hinglish translation and TTS audio generation.
 *
 * Route Summary:
 * ──────────────
 *  POST /api/tts/:lessonId  → Generate Hinglish translation (public)
 *  GET  /api/tts/:lessonId  → Get cached Hinglish translation (public)
 *
 * These routes are public because:
 *  - The translation is associated with the lesson content (not user-specific)
 *  - Anyone viewing a lesson should be able to hear it in Hinglish
 */

const express = require("express");
const router = express.Router();

// Import TTS controller functions
const {
  generateHinglishAudio,
  getCachedHinglish,
} = require("../controllers/ttsController");

/**
 * POST /api/tts/:lessonId
 * Generates (or returns cached) Hinglish translation for a lesson.
 * The translation is cached in the lesson document after first generation.
 * Params: lessonId - MongoDB ObjectId of the lesson
 */
router.post("/:lessonId", generateHinglishAudio);

/**
 * GET /api/tts/:lessonId
 * Returns the cached Hinglish translation for a lesson.
 * Returns null if translation hasn't been generated yet.
 * Params: lessonId - MongoDB ObjectId of the lesson
 */
router.get("/:lessonId", getCachedHinglish);

// Export the router for use in server.js
module.exports = router;
