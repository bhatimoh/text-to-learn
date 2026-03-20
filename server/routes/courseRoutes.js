/**
 * routes/courseRoutes.js
 * =======================
 * COURSE API ROUTES
 *
 * Defines all HTTP endpoints for course operations.
 * Wires together authentication middleware, controllers, and URL paths.
 *
 * Route Summary:
 * ──────────────
 *  POST   /api/courses          → Generate a new course (protected)
 *  GET    /api/courses/my       → Get authenticated user's courses (protected)
 *  GET    /api/courses/:id      → Get a single course by ID (public)
 *  DELETE /api/courses/:id      → Delete a course (protected, owner only)
 *
 * Middleware Chain for Protected Routes:
 *  Request → verifyToken → attachUser → Controller
 *
 *  1. verifyToken: Validates the JWT token from Authorization header
 *  2. attachUser:  Fetches user profile and upserts in DB, attaches to req.user
 *  3. Controller:  Handles the business logic
 */

const express = require("express");
const router = express.Router();

// Import auth middleware for route protection
const { verifyToken, attachUser } = require("../middlewares/authMiddleware");

// Import course controller functions
const {
  generateCourse,
  getMyCourses,
  getCourseById,
  deleteCourse,
} = require("../controllers/courseController");

// ─── Protected Routes ─────────────────────────────────────────────────────────
// These routes require a valid Auth0 JWT token in the Authorization header
// The verifyToken + attachUser middleware chain validates and sets req.user

/**
 * POST /api/courses
 * Generates a new course from a topic prompt.
 * Body: { prompt: "Introduction to Machine Learning" }
 */
router.post("/", verifyToken, attachUser, generateCourse);

/**
 * GET /api/courses/my
 * Returns all courses created by the authenticated user.
 * IMPORTANT: This route must be defined BEFORE /api/courses/:id
 * Otherwise Express would try to match "my" as a MongoDB ObjectId and fail.
 */
router.get("/my", verifyToken, attachUser, getMyCourses);

/**
 * DELETE /api/courses/:id
 * Deletes a course (only the creator can delete their own course).
 * Params: id - MongoDB ObjectId of the course
 */
router.delete("/:id", verifyToken, attachUser, deleteCourse);

// ─── Public Routes ─────────────────────────────────────────────────────────────
// These routes are accessible without authentication
// Anyone can view a course (for sharing/embedding purposes)

/**
 * GET /api/courses/:id
 * Returns a single course with all its modules and lesson stubs.
 * Params: id - MongoDB ObjectId of the course
 */
router.get("/:id", getCourseById);

// Export the router for use in server.js
module.exports = router;
