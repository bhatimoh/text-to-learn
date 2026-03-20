/**
 * controllers/lessonController.js
 * ================================
 * LESSON CONTROLLER - Business Logic for Lesson Operations
 *
 * This controller handles lesson-related API operations:
 *   1. getLessonById      - GET  /api/lessons/:id     (public)
 *   2. enrichLesson       - POST /api/lessons/:id/enrich (public, cached)
 *
 * Lazy Loading Strategy:
 * ─────────────────────
 * Lesson CONTENT is NOT generated when the course is created.
 * Instead, content is generated ON DEMAND when a user first opens a lesson.
 * This approach is called "lazy loading" and has several benefits:
 *   - Faster initial course generation (no need to generate all lessons upfront)
 *   - Reduced AI API costs (only generate content for lessons actually viewed)
 *   - Better user experience (course is available immediately after generation)
 *
 * Enrichment Flow:
 *  1. User clicks on a lesson in the frontend
 *  2. Frontend calls GET /api/lessons/:id
 *  3. If lesson.isEnriched === false, frontend calls POST /api/lessons/:id/enrich
 *  4. enrichLesson generates content via Gemini AI
 *  5. Content is saved to MongoDB (lesson.isEnriched = true)
 *  6. Subsequent opens serve content directly from DB (no AI call needed)
 */

const Lesson = require("../models/Lesson");
const Module = require("../models/Module");
const Course = require("../models/Course");
const { generateLessonContent } = require("../services/geminiService");

/**
 * getLessonById
 * -------------
 * Retrieves a single lesson by its MongoDB ObjectId.
 * Returns lesson data including content if it has been enriched.
 *
 * The frontend uses the `isEnriched` field to decide whether to
 * call the enrich endpoint or display existing content.
 *
 * @route   GET /api/lessons/:id
 * @access  Public
 */
const getLessonById = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id)
      .populate({
        path: "module",
        select: "title course order",
        populate: {
          path: "course",
          select: "title description", // Include course info for breadcrumb navigation
        },
      });

    if (!lesson) {
      res.status(404);
      throw new Error("Lesson not found");
    }

    res.status(200).json({
      success: true,
      lesson,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * enrichLesson
 * ------------
 * Generates detailed content for a lesson using Gemini AI.
 * Uses a "generate once, serve forever" pattern:
 *   - First call: Generate content via AI, save to DB, return content
 *   - Subsequent calls: Return existing content from DB (no AI call)
 *
 * This is the core "lazy loading" mechanism for lesson content.
 *
 * AI Generation Context:
 *  To generate relevant content, we need to provide Gemini with context:
 *   - Course title (for overall context)
 *   - Module title (for section context)
 *   - Lesson title (for specific content)
 *
 *  The controller fetches this context by populating module → course
 *  before calling the Gemini service.
 *
 * Generated Content Structure:
 *  {
 *    title: "Lesson Title",
 *    objectives: ["obj1", "obj2"],
 *    content: [
 *      { type: "heading", text: "..." },
 *      { type: "paragraph", text: "..." },
 *      { type: "code", language: "python", text: "..." },
 *      { type: "video", query: "search terms" },
 *      { type: "mcq", question: "...", options: [...], answer: 0, explanation: "..." }
 *    ]
 *  }
 *
 * @route   POST /api/lessons/:id/enrich
 * @access  Public (content is generated for anyone who views the lesson)
 */
const enrichLesson = async (req, res, next) => {
  try {
    // Fetch the lesson with full context (module → course)
    // This context is needed for AI prompt generation
    const lesson = await Lesson.findById(req.params.id).populate({
      path: "module",
      select: "title",
      populate: {
        path: "course",
        select: "title", // We need the course title for the AI prompt
      },
    });

    if (!lesson) {
      res.status(404);
      throw new Error("Lesson not found");
    }

    // --- Idempotency Check ---
    // If lesson is already enriched, return existing content immediately
    // This avoids redundant AI calls and ensures fast subsequent loads
    if (lesson.isEnriched && lesson.content && lesson.content.length > 0) {
      console.log(`📚 Lesson "${lesson.title}" already enriched, returning cached content`);
      return res.status(200).json({
        success: true,
        fromCache: true, // Tell frontend this was served from DB, not generated fresh
        lesson,
      });
    }

    // --- Extract Context for AI Prompt ---
    // Navigate the populated document to get course and module titles
    const moduleTitle = lesson.module?.title || "Unknown Module";
    const courseTitle = lesson.module?.course?.title || "Unknown Course";
    const lessonTitle = lesson.title;

    console.log(`🤖 Enriching lesson: "${lessonTitle}" in "${moduleTitle}" → "${courseTitle}"`);

    // --- Generate Lesson Content via Gemini AI ---
    // Pass full context so AI generates relevant, cohesive content
    const generatedContent = await generateLessonContent(
      courseTitle,
      moduleTitle,
      lessonTitle
    );

    // --- Save Generated Content to MongoDB ---
    // Update the lesson document with the AI-generated content
    const updatedLesson = await Lesson.findByIdAndUpdate(
      lesson._id,
      {
        $set: {
          // Save the content blocks array
          content: generatedContent.content,
          // Save learning objectives
          objectives: generatedContent.objectives || [],
          // Mark as enriched so future requests skip AI generation
          isEnriched: true,
        },
      },
      {
        new: true, // Return the updated document
        runValidators: true, // Run Mongoose validators on the updated data
      }
    ).populate({
      // Re-populate module and course for the response
      path: "module",
      select: "title course order",
      populate: {
        path: "course",
        select: "title description",
      },
    });

    console.log(`✅ Lesson "${lessonTitle}" enriched with ${generatedContent.content.length} content blocks`);

    res.status(200).json({
      success: true,
      fromCache: false, // Indicate this was freshly generated
      lesson: updatedLesson,
    });
  } catch (error) {
    next(error);
  }
};

// Export controller functions for use in routes
module.exports = {
  getLessonById,
  enrichLesson,
};
