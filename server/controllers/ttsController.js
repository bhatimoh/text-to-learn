/**
 * controllers/ttsController.js
 * =============================
 * TEXT-TO-SPEECH (TTS) CONTROLLER - Hinglish Audio Generation
 *
 * This controller handles multilingual audio generation for lessons.
 * It leverages Google Gemini's translation capabilities to convert English
 * lesson text to Hinglish, then uses the Web Speech API concept for TTS.
 *
 * Purpose:
 * ────────
 * Many learners in India are comfortable with spoken Hinglish (Hindi mixed
 * with English) but may find reading English text challenging. This feature
 * provides audio explanations of lesson content in Hinglish to improve
 * accessibility and comprehension.
 *
 * Flow:
 *  1. User clicks "Listen in Hinglish" button on a lesson
 *  2. Frontend sends POST /api/tts/:lessonId
 *  3. This controller fetches the lesson text from MongoDB
 *  4. Translates to Hinglish using Gemini AI
 *  5. Returns the Hinglish text (frontend uses Web Speech API for TTS)
 *     OR returns a cached translation if already generated
 *
 * Note on TTS approach:
 *  - We use Gemini for translation (English → Hinglish text)
 *  - The browser's Web Speech API handles text-to-speech playback
 *  - This avoids the complexity and cost of server-side audio generation
 *  - Future enhancement: Use Google Cloud TTS API for higher quality audio
 *
 * Endpoints:
 *   POST /api/tts/:lessonId  - Generate Hinglish translation for a lesson
 *   GET  /api/tts/:lessonId  - Get cached Hinglish translation (if exists)
 */

const Lesson = require("../models/Lesson");
const { translateToHinglish } = require("../services/geminiService");

/**
 * extractTextFromLesson
 * ----------------------
 * Helper function to extract all readable text from a lesson's content blocks.
 * Only extracts text from heading and paragraph blocks (skips code, video, MCQ).
 *
 * @param {Array} content - Array of content block objects
 * @returns {string} - Concatenated text from all readable blocks
 */
const extractTextFromLesson = (content) => {
  if (!Array.isArray(content)) return "";

  // Extract text from heading and paragraph blocks only
  // Code blocks aren't useful for audio, MCQs are separate
  return content
    .filter((block) => block.type === "heading" || block.type === "paragraph")
    .map((block) => block.text || "")
    .join(" ")
    .trim();
};

/**
 * generateHinglishAudio
 * ----------------------
 * Translates lesson content to Hinglish and returns it for TTS playback.
 *
 * Caching Strategy:
 *  - If the lesson already has a cached `hinglishAudio` field (translation stored),
 *    return it immediately without calling Gemini again
 *  - If not, generate the translation, save it to the lesson document, return it
 *
 * The "audio" here is actually Hinglish text, which the frontend converts
 * to speech using the browser's built-in Web Speech API (SpeechSynthesis).
 *
 * Request:
 *   POST /api/tts/:lessonId
 *
 * Success Response (200):
 * {
 *   "success": true,
 *   "hinglishText": "Yeh lesson machine learning ke baare mein hai...",
 *   "fromCache": false
 * }
 *
 * @route   POST /api/tts/:lessonId
 * @access  Public
 */
const generateHinglishAudio = async (req, res, next) => {
  try {
    // Fetch the lesson by ID
    const lesson = await Lesson.findById(req.params.lessonId);

    if (!lesson) {
      res.status(404);
      throw new Error("Lesson not found");
    }

    // --- Idempotency Check: Return cached translation if available ---
    // `hinglishAudio` stores the Hinglish text translation
    if (lesson.hinglishAudio) {
      console.log(`🎵 Returning cached Hinglish translation for lesson: "${lesson.title}"`);
      return res.status(200).json({
        success: true,
        hinglishText: lesson.hinglishAudio,
        fromCache: true, // Inform frontend this was served from cache
      });
    }

    // --- Check if lesson has content to translate ---
    if (!lesson.isEnriched || !lesson.content || lesson.content.length === 0) {
      res.status(400);
      throw new Error("Lesson content not yet generated. Please view the lesson first to generate content.");
    }

    // --- Extract readable text from the lesson content blocks ---
    // Concatenate all heading and paragraph text for translation
    const lessonText = extractTextFromLesson(lesson.content);

    if (!lessonText || lessonText.length === 0) {
      res.status(400);
      throw new Error("No readable text found in lesson content");
    }

    console.log(`🌐 Translating lesson "${lesson.title}" to Hinglish (${lessonText.length} chars)`);

    // --- Translate to Hinglish using Gemini AI ---
    // This calls the Gemini service to translate English text to Hinglish
    const hinglishText = await translateToHinglish(lessonText);

    // --- Cache the translation in the Lesson document ---
    // Store in `hinglishAudio` field for future requests
    await Lesson.findByIdAndUpdate(lesson._id, {
      $set: { hinglishAudio: hinglishText },
    });

    console.log(`✅ Hinglish translation generated for lesson: "${lesson.title}"`);

    // Return the Hinglish text for the frontend's TTS engine
    res.status(200).json({
      success: true,
      hinglishText,
      fromCache: false, // Freshly generated
      lessonTitle: lesson.title,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * getCachedHinglish
 * -----------------
 * Returns the cached Hinglish translation for a lesson, if it exists.
 * This is used by the frontend to check if translation is available
 * before triggering a new generation.
 *
 * @route   GET /api/tts/:lessonId
 * @access  Public
 */
const getCachedHinglish = async (req, res, next) => {
  try {
    // Only fetch the fields we need (efficiency)
    const lesson = await Lesson.findById(req.params.lessonId).select(
      "title hinglishAudio"
    );

    if (!lesson) {
      res.status(404);
      throw new Error("Lesson not found");
    }

    // Return null if not yet translated
    res.status(200).json({
      success: true,
      hinglishText: lesson.hinglishAudio || null,
      lessonTitle: lesson.title,
    });
  } catch (error) {
    next(error);
  }
};

// Export controller functions for use in routes
module.exports = {
  generateHinglishAudio,
  getCachedHinglish,
};
