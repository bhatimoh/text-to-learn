/**
 * src/utils/api.js
 * ================
 * API UTILITY - Centralized HTTP Client for Backend Communication
 *
 * This file creates a pre-configured Axios instance for all API calls
 * to the backend Express server. Centralizing API configuration here means:
 *   - Base URL only needs to be set once
 *   - Authentication headers are automatically attached
 *   - Error handling can be centralized via interceptors
 *   - API endpoints are organized in one place for easy reference
 *
 * Architecture:
 * ─────────────
 *  Components → call api.js functions → Axios sends HTTP request
 *  → Backend Express server processes → Returns JSON response
 *  → Axios returns response → Components update state
 *
 * Authentication:
 *  For protected routes, the Auth0 access token must be attached.
 *  Tokens are obtained using Auth0's getAccessTokenSilently() hook.
 *  The calling component must pass the token when calling protected endpoints.
 *
 * Base URL:
 *  - Development: Uses Vite proxy (/api → http://localhost:5000/api)
 *    Configured in vite.config.js as server.proxy
 *  - Production: Uses VITE_API_URL environment variable
 *    Set in Vercel project settings
 *
 * Usage Example:
 *   import { courseAPI } from "@/utils/api";
 *   const course = await courseAPI.generate(token, { prompt: "React Hooks" });
 */

import axios from "axios";

// ─── Base URL Configuration ────────────────────────────────────────────────────
// In development: Vite proxy forwards /api requests to localhost:5000
// In production:  VITE_API_URL points to the Render backend URL
// Fallback to "/api" for Vite proxy in development
const API_BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : "/api";

// ─── Axios Instance ────────────────────────────────────────────────────────────
// Create a pre-configured Axios instance with default settings
// All API calls in this file use this instance
const apiClient = axios.create({
  baseURL: API_BASE_URL, // All requests are relative to this base URL
  headers: {
    "Content-Type": "application/json", // All requests send JSON
  },
  timeout: 60000, // 60 second timeout (AI generation can take 20-30 seconds)
});

// ─── Helper: Create Auth Headers ──────────────────────────────────────────────
/**
 * getAuthHeaders
 * --------------
 * Creates the Authorization header object for authenticated requests.
 * The token is the Auth0 access token obtained via useAuth0().getAccessTokenSilently()
 *
 * @param {string} token - Auth0 access token (JWT)
 * @returns {Object} - Headers object with Authorization Bearer token
 */
const getAuthHeaders = (token) => ({
  Authorization: `Bearer ${token}`,
});

// ─── Course API Functions ──────────────────────────────────────────────────────
/**
 * courseAPI
 * ---------
 * Functions for course-related API operations.
 * All functions return Axios response objects (access .data for the payload).
 */
export const courseAPI = {
  /**
   * generate
   * --------
   * Creates a new AI-generated course from a topic prompt.
   * Calls POST /api/courses with the user's topic prompt.
   * Requires authentication (Auth0 access token).
   *
   * @param {string} token  - Auth0 access token
   * @param {string} prompt - The topic prompt (e.g., "Introduction to React Hooks")
   * @returns {Promise<{success, course}>} - The generated course object
   */
  generate: (token, prompt) =>
    apiClient.post(
      "/courses",
      { prompt },
      { headers: getAuthHeaders(token) }
    ),

  /**
   * getMyCourses
   * ------------
   * Fetches all courses created by the authenticated user.
   * Calls GET /api/courses/my
   * Requires authentication.
   *
   * @param {string} token - Auth0 access token
   * @returns {Promise<{success, count, courses}>} - Array of user's courses
   */
  getMyCourses: (token) =>
    apiClient.get("/courses/my", {
      headers: getAuthHeaders(token),
    }),

  /**
   * getById
   * -------
   * Fetches a single course by its MongoDB ObjectId.
   * Calls GET /api/courses/:id
   * Public - no authentication required.
   *
   * @param {string} courseId - MongoDB ObjectId of the course
   * @returns {Promise<{success, course}>} - The course with populated modules/lessons
   */
  getById: (courseId) => apiClient.get(`/courses/${courseId}`),

  /**
   * delete
   * ------
   * Deletes a course (only the creator can delete their course).
   * Calls DELETE /api/courses/:id
   * Requires authentication.
   *
   * @param {string} token    - Auth0 access token
   * @param {string} courseId - MongoDB ObjectId of the course to delete
   * @returns {Promise<{success, message}>}
   */
  delete: (token, courseId) =>
    apiClient.delete(`/courses/${courseId}`, {
      headers: getAuthHeaders(token),
    }),
};

// ─── Lesson API Functions ──────────────────────────────────────────────────────
/**
 * lessonAPI
 * ---------
 * Functions for lesson-related API operations.
 */
export const lessonAPI = {
  /**
   * getById
   * -------
   * Fetches a lesson by its MongoDB ObjectId.
   * Calls GET /api/lessons/:id
   * Returns lesson with content (if already enriched).
   *
   * @param {string} lessonId - MongoDB ObjectId of the lesson
   * @returns {Promise<{success, lesson}>}
   */
  getById: (lessonId) => apiClient.get(`/lessons/${lessonId}`),

  /**
   * enrich
   * ------
   * Triggers AI content generation for a lesson (lazy loading).
   * Calls POST /api/lessons/:id/enrich
   * - If already enriched: returns cached content instantly
   * - If not enriched: calls Gemini AI, may take 15-30 seconds
   *
   * @param {string} lessonId - MongoDB ObjectId of the lesson
   * @returns {Promise<{success, fromCache, lesson}>}
   */
  enrich: (lessonId) => apiClient.post(`/lessons/${lessonId}/enrich`),
};

// ─── YouTube API Functions ────────────────────────────────────────────────────
/**
 * youtubeAPI
 * ----------
 * Functions for YouTube video search (backend proxy).
 */
export const youtubeAPI = {
  /**
   * search
   * ------
   * Searches YouTube for a video matching the query.
   * Calls GET /api/youtube?query=<search_terms>
   * Results are cached server-side to reduce API quota usage.
   *
   * @param {string} query - The search query (from lesson's video block)
   * @returns {Promise<{success, video}>} - Video details with embedUrl
   */
  search: (query) =>
    apiClient.get("/youtube", {
      params: { query }, // Adds ?query=... to the URL
    }),
};

// ─── TTS API Functions ────────────────────────────────────────────────────────
/**
 * ttsAPI
 * ------
 * Functions for Text-to-Speech (Hinglish audio generation).
 */
export const ttsAPI = {
  /**
   * generate
   * --------
   * Generates or retrieves cached Hinglish translation for a lesson.
   * Calls POST /api/tts/:lessonId
   * Returns Hinglish text that the frontend speaks using Web Speech API.
   *
   * @param {string} lessonId - MongoDB ObjectId of the lesson
   * @returns {Promise<{success, hinglishText, fromCache}>}
   */
  generate: (lessonId) => apiClient.post(`/tts/${lessonId}`),

  /**
   * getCached
   * ---------
   * Checks if a Hinglish translation already exists for a lesson.
   * Calls GET /api/tts/:lessonId
   * Returns null if not yet generated.
   *
   * @param {string} lessonId - MongoDB ObjectId of the lesson
   * @returns {Promise<{success, hinglishText}>}
   */
  getCached: (lessonId) => apiClient.get(`/tts/${lessonId}`),
};

// Also export the raw axios client for any custom requests
export default apiClient;
