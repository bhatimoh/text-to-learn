/**
 * routes/lessonRoutes.js
 * =======================
 * LESSON API ROUTES
 *
 * Defines HTTP endpoints for lesson operations.
 *
 * Route Summary:
 * ──────────────
 *  GET  /api/lessons/:id          → Get a lesson by ID (public)
 *  POST /api/lessons/:id/enrich   → Generate/fetch lesson content (public, cached)
 *
 * Note: Lesson routes are public because:
 *  - Course content should be viewable by anyone with the link
 *  - AI generation is idempotent (cached after first generation)
 *  - Authentication only required for course creation and saving
 */

const express = require("express");
const router = express.Router();

// Import lesson controller functions
const { getLessonById, enrichLesson } = require("../controllers/lessonController");

/**
 * GET /api/lessons/:id
 * Retrieves a lesson by its MongoDB ObjectId.
 * Returns lesson metadata and content (if enriched).
 * Params: id - MongoDB ObjectId of the lesson
 */
router.get("/:id", getLessonById);

/**
 * POST /api/lessons/:id/enrich
 * Triggers AI content generation for a lesson (lazy loading).
 * - If lesson is already enriched: returns cached content from DB
 * - If not enriched: calls Gemini AI, saves to DB, returns content
 * Params: id - MongoDB ObjectId of the lesson
 */
router.post("/:id/enrich", enrichLesson);

// Export the router for use in server.js
module.exports = router;
