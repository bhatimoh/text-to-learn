/**
 * controllers/courseController.js
 * ================================
 * COURSE CONTROLLER - Business Logic for Course Operations
 *
 * This controller handles all course-related API operations:
 *   1. generateCourse   - POST /api/courses         (protected)
 *   2. getMyCourses     - GET  /api/courses/my       (protected)
 *   3. getCourseById    - GET  /api/courses/:id      (public)
 *   4. deleteCourse     - DELETE /api/courses/:id   (protected, owner only)
 *
 * Data Flow for Course Generation:
 *  1. User sends topic prompt via POST /api/courses
 *  2. authMiddleware validates JWT and attaches req.user
 *  3. generateCourse controller:
 *     a. Validates input
 *     b. Calls Gemini AI to get course outline
 *     c. Creates Course document in MongoDB
 *     d. For each module: creates Module document, creates Lesson stubs
 *     e. Links Modules → Course, Lessons → Modules
 *     f. Associates Course with the user
 *     g. Returns populated course with modules and lesson titles
 *
 * Note: Lesson CONTENT is NOT generated here (lazy loading).
 * Lesson content is generated on-demand when user opens a lesson.
 * This avoids generating potentially hundreds of lessons upfront.
 */

const Course = require("../models/Course");
const Module = require("../models/Module");
const Lesson = require("../models/Lesson");
const User = require("../models/User");
const { generateCourseOutline } = require("../services/geminiService");

/**
 * generateCourse
 * --------------
 * Creates a new course from a user's topic prompt.
 *
 * This is the main generation endpoint. It orchestrates:
 *  1. AI outline generation (Gemini)
 *  2. Database persistence (MongoDB via Mongoose)
 *  3. Hierarchical linking (Course → Modules → Lesson stubs)
 *
 * Request Body:
 *  { "prompt": "Introduction to Machine Learning" }
 *
 * Response:
 *  { success: true, course: { ...populatedCourseObject } }
 *
 * @route   POST /api/courses
 * @access  Protected (requires valid Auth0 JWT)
 */
const generateCourse = async (req, res, next) => {
  try {
    // --- Step 1: Input Validation ---
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== "string" || prompt.trim().length < 3) {
      res.status(400);
      throw new Error("Please provide a valid topic prompt (at least 3 characters)");
    }

    const trimmedPrompt = prompt.trim();
    console.log(`🎓 Generating course for topic: "${trimmedPrompt}"`);

    // --- Step 2: Generate Course Outline via Gemini AI ---
    // This makes an API call to Google Gemini and returns structured JSON:
    // { title, description, tags, modules: [{ title, lessons: [string] }] }
    const outline = await generateCourseOutline(trimmedPrompt);
    console.log(`✅ AI generated outline: "${outline.title}" with ${outline.modules.length} modules`);

    // --- Step 3: Create the Course Document in MongoDB ---
    const course = await Course.create({
      title: outline.title,
      description: outline.description || "",
      creator: req.user.auth0Id, // Auth0 `sub` from the authenticated user
      tags: outline.tags || [],
      originalPrompt: trimmedPrompt,
      modules: [], // Will be populated as we create modules below
    });

    // --- Step 4: Create Module and Lesson Documents ---
    // We process modules sequentially to maintain order
    const createdModuleIds = [];

    for (let moduleIndex = 0; moduleIndex < outline.modules.length; moduleIndex++) {
      const moduleData = outline.modules[moduleIndex];

      // Create the Module document
      const module = await Module.create({
        title: moduleData.title,
        course: course._id,   // Reference to parent Course
        order: moduleIndex,   // Preserve module order
        lessons: [],          // Will be populated as we create lessons
      });

      // Create stub Lesson documents for each lesson title
      // "Stub" means: only title is set, content is empty (generated lazily)
      const createdLessonIds = [];

      for (let lessonIndex = 0; lessonIndex < moduleData.lessons.length; lessonIndex++) {
        const lessonTitle = moduleData.lessons[lessonIndex];

        const lesson = await Lesson.create({
          title: lessonTitle,
          module: module._id,   // Reference to parent Module
          order: lessonIndex,   // Preserve lesson order
          content: [],          // Empty - will be AI-generated when lesson is opened
          isEnriched: false,    // Not yet enriched with full content
        });

        createdLessonIds.push(lesson._id);
      }

      // Update the Module document to include all its lesson IDs
      await Module.findByIdAndUpdate(module._id, {
        $set: { lessons: createdLessonIds },
      });

      createdModuleIds.push(module._id);
    }

    // --- Step 5: Update Course with all Module IDs ---
    await Course.findByIdAndUpdate(course._id, {
      $set: { modules: createdModuleIds },
    });

    // --- Step 6: Associate Course with the Authenticated User ---
    // Push the new course ID into the user's courses array
    await User.findByIdAndUpdate(req.user._id, {
      $push: { courses: course._id },
    });

    // --- Step 7: Fetch the fully populated Course for the response ---
    // This joins modules and their lessons for a complete response
    const populatedCourse = await Course.findById(course._id)
      .populate({
        path: "modules",
        populate: {
          path: "lessons",
          select: "title order isEnriched", // Only return necessary lesson fields
        },
      });

    console.log(`✅ Course "${course.title}" created with ID: ${course._id}`);

    // Return success response with the full course structure
    res.status(201).json({
      success: true,
      message: "Course generated successfully!",
      course: populatedCourse,
    });
  } catch (error) {
    // Pass error to the global error handler middleware
    next(error);
  }
};

/**
 * getMyCourses
 * ------------
 * Returns all courses created by the authenticated user.
 * Used to populate the user's course library/dashboard.
 *
 * Response includes course metadata but NOT full lesson content
 * (to keep the response payload small).
 *
 * @route   GET /api/courses/my
 * @access  Protected (requires valid Auth0 JWT)
 */
const getMyCourses = async (req, res, next) => {
  try {
    // Find all courses where creator matches the authenticated user's Auth0 ID
    // Sort by newest first (descending createdAt)
    const courses = await Course.find({ creator: req.user.auth0Id })
      .sort({ createdAt: -1 }) // Newest courses first
      .populate({
        path: "modules",
        select: "title order", // Only include module title and order
        populate: {
          path: "lessons",
          select: "title order isEnriched", // Only include basic lesson info
        },
      });

    res.status(200).json({
      success: true,
      count: courses.length, // Total number of courses
      courses,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * getCourseById
 * -------------
 * Returns a single course by its MongoDB ObjectId.
 * This is a PUBLIC endpoint - anyone can view a course without authentication.
 *
 * Response includes the full course structure with modules and lesson stubs
 * (but not lesson content - that's loaded separately per lesson).
 *
 * @route   GET /api/courses/:id
 * @access  Public
 */
const getCourseById = async (req, res, next) => {
  try {
    // Fetch the course with fully populated modules and lesson stubs
    const course = await Course.findById(req.params.id).populate({
      path: "modules",
      options: { sort: { order: 1 } }, // Sort modules by order field
      populate: {
        path: "lessons",
        select: "title order isEnriched objectives", // Include objectives for overview
        options: { sort: { order: 1 } }, // Sort lessons by order field
      },
    });

    // Return 404 if course doesn't exist
    if (!course) {
      res.status(404);
      throw new Error("Course not found");
    }

    res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * deleteCourse
 * ------------
 * Deletes a course and all its associated modules and lessons.
 * Only the course creator can delete their own course.
 *
 * This performs a cascading delete:
 *  1. Deletes all Lesson documents belonging to this course's modules
 *  2. Deletes all Module documents belonging to this course
 *  3. Deletes the Course document itself
 *  4. Removes the course reference from the User's courses array
 *
 * @route   DELETE /api/courses/:id
 * @access  Protected (requires valid Auth0 JWT, must be course owner)
 */
const deleteCourse = async (req, res, next) => {
  try {
    // Find the course by ID
    const course = await Course.findById(req.params.id).populate("modules");

    if (!course) {
      res.status(404);
      throw new Error("Course not found");
    }

    // Authorization check: only the creator can delete their course
    if (course.creator !== req.user.auth0Id) {
      res.status(403);
      throw new Error("You are not authorized to delete this course");
    }

    // Cascading delete: remove all lessons in all modules
    for (const module of course.modules) {
      // Delete all lessons in this module
      await Lesson.deleteMany({ module: module._id });
    }

    // Delete all modules of this course
    await Module.deleteMany({ course: course._id });

    // Delete the course itself
    await Course.findByIdAndDelete(course._id);

    // Remove the course reference from the user's courses array
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { courses: course._id },
    });

    res.status(200).json({
      success: true,
      message: "Course and all its content deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Export all controller functions for use in routes
module.exports = {
  generateCourse,
  getMyCourses,
  getCourseById,
  deleteCourse,
};
