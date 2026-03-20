/**
 * routes/youtubeRoutes.js
 * ========================
 * YOUTUBE API ROUTES
 *
 * Defines HTTP endpoints for YouTube video search.
 *
 * Route Summary:
 * ──────────────
 *  GET /api/youtube?query=<search>  → Search YouTube for a video (public)
 *
 * This is a public proxy endpoint. The frontend calls this instead of
 * calling YouTube directly to keep the API key secure on the server.
 */

const express = require("express");
const router = express.Router();

// Import the YouTube controller
const { searchVideo } = require("../controllers/youtubeController");

/**
 * GET /api/youtube
 * Searches YouTube Data API for a video matching the query.
 * Query Params: query (string, required) - The search terms
 * Example: GET /api/youtube?query=machine+learning+tutorial
 */
router.get("/", searchVideo);

// Export the router for use in server.js
module.exports = router;
