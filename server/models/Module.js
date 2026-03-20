/**
 * models/Module.js
 * ================
 * MODULE MONGOOSE SCHEMA
 *
 * Represents a single module (section) within a course.
 * A module groups related lessons together under a common theme.
 *
 * Hierarchy Position:
 *   Course → Module → Lessons
 *
 * Relationships:
 *  - A Module belongs to exactly one Course (required reference)
 *  - A Module contains many Lessons (one-to-many via `lessons` array of ObjectIds)
 *
 * Example:
 *   Course: "Introduction to Machine Learning"
 *   Module: "Supervised Learning Basics"
 *     Lesson 1: "What is Supervised Learning?"
 *     Lesson 2: "Linear Regression"
 *     Lesson 3: "Classification vs Regression"
 */

const mongoose = require("mongoose");

// Define the Module schema
const moduleSchema = new mongoose.Schema(
  {
    // title: The name of this module
    // e.g., "Supervised Learning Basics"
    title: {
      type: String,
      required: true,
      trim: true,
    },

    // course: Reference to the parent Course document
    // Required so we always know which course a module belongs to
    // Used for reverse lookups like "get all modules for course X"
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",    // References the Course model
      required: true,   // Every module must belong to a course
      index: true,      // Indexed for fast course-based queries
    },

    // lessons: Ordered array of Lesson ObjectIds in this module
    // The order matters — index 0 is the first lesson to study
    lessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Lesson", // References the Lesson model for population
      },
    ],

    // order: Position of this module within its course (0-indexed)
    // Used to maintain proper ordering when retrieving modules
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    // timestamps: Automatically adds `createdAt` and `updatedAt` fields
    timestamps: true,
  }
);

// Export the model for use in controllers
module.exports = mongoose.model("Module", moduleSchema);
