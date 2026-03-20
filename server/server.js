/**
 * server.js
 * =========
 * APPLICATION ENTRY POINT - Express Server
 *
 * This is the main entry file for the Node.js + Express backend.
 * It brings together all the pieces of the application:
 *   1. Environment configuration (dotenv)
 *   2. Database connection (MongoDB via Mongoose)
 *   3. Express middleware stack (cors, body parsing, logging)
 *   4. API routes mounting (courses, lessons, youtube, tts)
 *   5. Global error handling
 *   6. Server start
 *
 * Application Architecture Overview:
 * ────────────────────────────────────
 *
 *  Incoming HTTP Request
 *        ↓
 *  [CORS Middleware]          → Allows cross-origin requests from frontend
 *        ↓
 *  [Body Parser Middleware]   → Parses JSON request bodies
 *        ↓
 *  [Morgan Logger]            → Logs all incoming requests (dev mode)
 *        ↓
 *  [Route Handlers]           → Routes request to the correct controller
 *     /api/courses     → courseRoutes.js   → courseController.js
 *     /api/lessons     → lessonRoutes.js   → lessonController.js
 *     /api/youtube     → youtubeRoutes.js  → youtubeController.js
 *     /api/tts         → ttsRoutes.js      → ttsController.js
 *        ↓
 *  [404 Handler]              → Catches unmatched routes
 *        ↓
 *  [Global Error Handler]     → Formats and returns error responses
 *        ↓
 *  JSON Response to Client
 *
 * Environment Variables Required (see .env.example):
 *   PORT            - Port to run the server on (default: 5000)
 *   MONGO_URI       - MongoDB Atlas connection string
 *   AUTH0_ISSUER    - Auth0 domain (e.g., https://your-domain.auth0.com/)
 *   AUTH0_AUDIENCE  - Auth0 API identifier
 *   GEMINI_API_KEY  - Google Gemini AI API key
 *   YOUTUBE_API_KEY - YouTube Data API v3 key
 *   NODE_ENV        - Environment (development/production)
 *
 * Deployment:
 *   - Local: node server.js or npm run dev (with nodemon)
 *   - Render: node server.js (auto-started by Render)
 */

// ─── Load Environment Variables ───────────────────────────────────────────────
// Must be called FIRST before any other imports that use process.env
// dotenv reads .env file and populates process.env with key-value pairs
require("dotenv").config();

// ─── Core Imports ─────────────────────────────────────────────────────────────
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

// ─── Internal Imports ─────────────────────────────────────────────────────────
const connectDB = require("./config/db");              // MongoDB connection function
const courseRoutes = require("./routes/courseRoutes"); // /api/courses
const lessonRoutes = require("./routes/lessonRoutes"); // /api/lessons
const youtubeRoutes = require("./routes/youtubeRoutes"); // /api/youtube
const ttsRoutes = require("./routes/ttsRoutes");       // /api/tts
const { notFound, errorHandler } = require("./middlewares/errorMiddleware"); // Error handling

// ─── Connect to MongoDB ───────────────────────────────────────────────────────
// Establishes the database connection before starting the server
// If connection fails, connectDB exits the process (see config/db.js)
connectDB();

// ─── Initialize Express Application ──────────────────────────────────────────
const app = express();

// ─── CORS Configuration ───────────────────────────────────────────────────────
// CORS (Cross-Origin Resource Sharing) must be configured to allow the
// React frontend (running on a different origin) to make API requests.
//
// In development: frontend runs on http://localhost:5173 (Vite default)
// In production:  frontend runs on https://your-app.vercel.app
//
// We read allowed origins from CORS_ORIGIN env variable, falling back to localhost
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
  : ["http://localhost:5173", "http://localhost:3000"];

app.use(
  cors({
    // origin: Allow requests from specified frontend URL(s)
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., mobile apps, curl, Postman)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        callback(null, true); // Origin is allowed
      } else {
        callback(new Error(`CORS policy: Origin ${origin} not allowed`));
      }
    },
    // credentials: Allow cookies and authorization headers in cross-origin requests
    // Required for Auth0 token-based authentication
    credentials: true,
    // methods: HTTP methods allowed for cross-origin requests
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    // allowedHeaders: Headers the client is allowed to send
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── Body Parsing Middleware ──────────────────────────────────────────────────
// Parse incoming request bodies as JSON
// Without this, req.body would be undefined for POST/PUT requests
app.use(express.json({ limit: "10mb" }));         // Parse JSON bodies (up to 10MB)
app.use(express.urlencoded({ extended: true }));   // Parse URL-encoded form data

// ─── Request Logger Middleware ────────────────────────────────────────────────
// Morgan logs HTTP requests to the console in development
// Format: "GET /api/courses/my 200 45ms"
if (process.env.NODE_ENV !== "production") {
  // "dev" format: colored, concise output for development
  app.use(morgan("dev"));
}

// ─── Health Check Endpoint ────────────────────────────────────────────────────
// Simple endpoint to verify the server is running
// Useful for deployment health checks (Render, load balancers, etc.)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Text-to-Learn API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
// Mount all route modules under /api prefix
// Each route module handles a specific domain of the application

// Course routes: CRUD operations for courses
// POST /api/courses        → Generate new course
// GET  /api/courses/my     → Get user's courses
// GET  /api/courses/:id    → Get course by ID
// DELETE /api/courses/:id  → Delete course
app.use("/api/courses", courseRoutes);

// Lesson routes: Lesson retrieval and AI content enrichment
// GET  /api/lessons/:id          → Get lesson by ID
// POST /api/lessons/:id/enrich   → Generate/get lesson content
app.use("/api/lessons", lessonRoutes);

// YouTube routes: Secure proxy for YouTube Data API v3
// GET /api/youtube?query=...     → Search YouTube for a video
app.use("/api/youtube", youtubeRoutes);

// TTS routes: Hinglish translation and text-to-speech
// POST /api/tts/:lessonId        → Generate Hinglish translation
// GET  /api/tts/:lessonId        → Get cached Hinglish translation
app.use("/api/tts", ttsRoutes);

// ─── Error Handling Middleware ────────────────────────────────────────────────
// IMPORTANT: Error handlers must be registered AFTER all routes

// notFound: Handles any requests that don't match the routes above
// Creates a 404 error and passes it to errorHandler
app.use(notFound);

// errorHandler: Global error handler for all errors passed via next(error)
// Returns consistent JSON error responses with appropriate status codes
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
// Read port from environment variables, defaulting to 5000
const PORT = process.env.PORT || 5000;

// Start listening for incoming connections
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════════╗
  ║        Text-to-Learn API Server Running          ║
  ╠══════════════════════════════════════════════════╣
  ║  🚀 Server:  http://localhost:${PORT}               ║
  ║  🌍 Mode:    ${(process.env.NODE_ENV || "development").padEnd(20)} ║
  ║  📊 Health:  http://localhost:${PORT}/health          ║
  ╚══════════════════════════════════════════════════╝
  `);
});

// Export the app for testing purposes
module.exports = app;
