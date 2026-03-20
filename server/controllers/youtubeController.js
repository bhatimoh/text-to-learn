/**
 * controllers/youtubeController.js
 * =================================
 * YOUTUBE CONTROLLER - Business Logic for YouTube Video Search
 *
 * This controller handles the YouTube video search API endpoint.
 * It acts as a secure proxy between the frontend and the YouTube Data API v3.
 *
 * Why a Backend Proxy?
 * ────────────────────
 * The YouTube API key should NEVER be exposed in frontend code because:
 *  - Frontend JS is visible to all users (anyone can view source)
 *  - An exposed API key can be stolen and used to exhaust your quota
 *  - Backend proxy keeps the API key secure in environment variables
 *
 * Flow:
 *  1. Frontend VideoBlock renders with a { type: "video", query: "..." } block
 *  2. Frontend calls GET /api/youtube?query=<search_terms>
 *  3. This controller validates the query parameter
 *  4. Calls youtubeService.searchYouTubeVideo(query)
 *  5. Returns videoId, embedUrl, title, thumbnail to the frontend
 *  6. Frontend renders <iframe> with the embedUrl
 *
 * Endpoint:
 *   GET /api/youtube?query=<search_string>
 *   Response: { success, video: { videoId, embedUrl, title, thumbnail } }
 */

const { searchYouTubeVideo } = require("../services/youtubeService");

/**
 * searchVideo
 * -----------
 * Searches YouTube for an educational video matching the given query.
 * Returns the most relevant embeddable video result.
 *
 * Query Parameters:
 *  - query (required): The search string (e.g., "machine learning basics tutorial")
 *
 * Success Response (200):
 * {
 *   "success": true,
 *   "video": {
 *     "videoId": "dQw4w9WgXcQ",
 *     "title": "Machine Learning Basics Tutorial",
 *     "channelTitle": "Tech Education",
 *     "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
 *     "embedUrl": "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
 *     "watchUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
 *   }
 * }
 *
 * Not Found Response (200 with null):
 * {
 *   "success": true,
 *   "video": null,
 *   "message": "No videos found for this query"
 * }
 *
 * @route   GET /api/youtube
 * @access  Public
 * @param   {string} req.query.query - The YouTube search query
 */
const searchVideo = async (req, res, next) => {
  try {
    // Extract the search query from URL query parameters
    // e.g., GET /api/youtube?query=machine+learning+basics
    const { query } = req.query;

    // --- Input Validation ---
    // Ensure query parameter exists and is a non-empty string
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      res.status(400);
      throw new Error("Please provide a valid search query parameter");
    }

    const trimmedQuery = query.trim();

    // --- Search YouTube via the service ---
    // The service handles caching and API calls
    const video = await searchYouTubeVideo(trimmedQuery);

    // --- Handle Empty Results ---
    // YouTube might return no results for very specific or unusual queries
    if (!video) {
      return res.status(200).json({
        success: true,
        video: null,
        message: `No videos found for query: "${trimmedQuery}"`,
      });
    }

    // Return the video data to the frontend
    res.status(200).json({
      success: true,
      video,
    });
  } catch (error) {
    next(error);
  }
};

// Export for use in routes
module.exports = { searchVideo };
