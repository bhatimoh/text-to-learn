/**
 * middlewares/errorMiddleware.js
 * ==============================
 * GLOBAL ERROR HANDLING MIDDLEWARE
 *
 * Express uses a special 4-argument middleware signature (err, req, res, next)
 * to recognize error-handling middleware. This file provides two such handlers:
 *
 *  1. notFound - Handles requests to undefined routes (404)
 *  2. errorHandler - Catches all errors passed via next(error) calls
 *
 * Error Handling Flow:
 *  Controller/Service throws error
 *  → next(error) is called in controller
 *  → Express skips all regular middleware
 *  → errorHandler middleware runs
 *  → Returns structured JSON error response to client
 *
 * Error Response Format (consistent across all errors):
 * {
 *   "success": false,
 *   "message": "Human-readable error message",
 *   "stack": "Stack trace (only in development mode)"
 * }
 *
 * HTTP Status Codes Used:
 *  - 400 Bad Request: Validation errors, malformed input
 *  - 401 Unauthorized: Missing or invalid JWT token
 *  - 403 Forbidden: Valid token but insufficient permissions
 *  - 404 Not Found: Resource or route not found
 *  - 500 Internal Server Error: Unexpected server errors
 */

/**
 * notFound
 * --------
 * Middleware to handle requests to routes that don't exist.
 * Creates a 404 error and passes it to the next error handler.
 *
 * This should be registered AFTER all valid routes:
 *   app.use('/api', routes);
 *   app.use(notFound);       ← catches any unmatched routes
 *   app.use(errorHandler);   ← handles the 404 error created above
 *
 * @param {Request} req - The Express request object
 * @param {Response} res - The Express response object
 * @param {Function} next - Express next function to pass to errorHandler
 */
const notFound = (req, res, next) => {
  // Create a descriptive error message that includes the requested URL
  const error = new Error(`🔍 Route not found: ${req.originalUrl}`);

  // Set the status code on the response (will be read by errorHandler)
  res.status(404);

  // Pass the error to the global error handler
  next(error);
};

/**
 * errorHandler
 * ------------
 * Global error handling middleware that processes ALL errors.
 * Returns a consistent JSON error response to the client.
 *
 * Error Type Handling:
 *
 * 1. UnauthorizedError (from express-jwt):
 *    - Thrown when the JWT token is missing, invalid, or expired
 *    - Returns 401 Unauthorized
 *
 * 2. ValidationError (from Mongoose):
 *    - Thrown when document data doesn't meet schema constraints
 *    - Returns 400 Bad Request with field-level error messages
 *
 * 3. CastError (from Mongoose):
 *    - Thrown when an invalid ObjectId format is used in a query
 *    - e.g., GET /api/courses/not-a-valid-id
 *    - Returns 400 Bad Request
 *
 * 4. Duplicate Key Error (MongoDB code 11000):
 *    - Thrown when inserting a document with a duplicate unique field
 *    - Returns 400 Bad Request
 *
 * 5. Everything else:
 *    - Returns 500 Internal Server Error
 *
 * @param {Error} err - The error object (passed via next(err))
 * @param {Request} req - The Express request object
 * @param {Response} res - The Express response object
 * @param {Function} next - Express next function (must be declared even if unused)
 */
const errorHandler = (err, req, res, next) => {
  // Log the full error for server-side debugging
  console.error("❌ Error:", err.message);
  if (process.env.NODE_ENV === "development") {
    console.error(err.stack);
  }

  // Determine the HTTP status code
  // Use the status code set on the response, or fall back to 500
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;

  // --- Handle Auth0 JWT Errors ---
  // express-jwt throws UnauthorizedError for invalid/missing tokens
  if (err.name === "UnauthorizedError") {
    statusCode = 401;
    message = "Invalid or expired authentication token. Please log in again.";
  }

  // --- Handle Mongoose Validation Errors ---
  // Thrown when document fields fail schema validation
  if (err.name === "ValidationError") {
    statusCode = 400;
    // Extract individual field errors and join them into one message
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  // --- Handle Mongoose CastError (invalid ObjectId) ---
  // Thrown when querying with a non-ObjectId string like "abc123"
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 400;
    message = `Invalid ID format: "${err.value}" is not a valid resource ID`;
  }

  // --- Handle MongoDB Duplicate Key Error ---
  // Error code 11000 means a unique field constraint was violated
  if (err.code === 11000) {
    statusCode = 400;
    // Extract the field name from the error details
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `Duplicate value: A record with this ${field} already exists`;
  }

  // Send the formatted error response to the client
  res.status(statusCode).json({
    success: false,
    message,
    // Include stack trace ONLY in development (never expose in production)
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
};

// Export both middleware functions for use in server.js
module.exports = { notFound, errorHandler };
