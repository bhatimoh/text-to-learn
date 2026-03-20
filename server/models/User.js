/**
 * models/User.js
 * ==============
 * USER MONGOOSE SCHEMA
 *
 * Represents a registered user in the system.
 * Users are authenticated via Auth0 (OAuth 2.0).
 * The `auth0Id` field (the `sub` claim from Auth0 JWT) uniquely identifies each user.
 *
 * Relationships:
 *  - A User can own many Courses (one-to-many via `courses` array of ObjectIds)
 *
 * Flow:
 *  1. User logs in via Auth0 on the frontend
 *  2. Backend receives the Auth0 access token, verifies it
 *  3. Backend upserts (findOrCreate) a User document using the `sub` claim
 *  4. Subsequent requests use `req.user` populated by the auth middleware
 */

const mongoose = require("mongoose");

// Define the User schema
const userSchema = new mongoose.Schema(
  {
    // auth0Id: The unique identifier from Auth0 (the `sub` claim in the JWT)
    // Format: "auth0|<unique_id>" or "google-oauth2|<unique_id>"
    auth0Id: {
      type: String,
      required: true,
      unique: true, // Ensures no duplicate users
      index: true,  // Indexed for fast lookup during token verification
    },

    // email: The user's email address obtained from Auth0's /userinfo endpoint
    email: {
      type: String,
      required: true,
      lowercase: true, // Always store emails in lowercase for consistency
      trim: true,
    },

    // name: Display name from Auth0 (could be Google name, GitHub username, etc.)
    name: {
      type: String,
      trim: true,
    },

    // picture: Profile picture URL from the OAuth provider
    picture: {
      type: String,
      default: "", // Empty string if no profile picture is available
    },

    // courses: Array of ObjectIds referencing courses created by this user
    // This enables efficient lookup of all courses belonging to a user
    courses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course", // References the Course model
      },
    ],
  },
  {
    // timestamps: Automatically adds `createdAt` and `updatedAt` fields
    timestamps: true,
  }
);

// Export the model so controllers can use it for DB operations
module.exports = mongoose.model("User", userSchema);
