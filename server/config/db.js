/**
 * config/db.js
 * ============
 * DATABASE CONNECTION CONFIGURATION
 *
 * This file handles the MongoDB connection using Mongoose.
 * It reads the MONGO_URI from environment variables and
 * establishes a persistent connection to the database.
 *
 * Flow:
 *  1. Import mongoose
 *  2. Export an async function `connectDB`
 *  3. `connectDB` is called once in server.js at startup
 *  4. On success, logs the host; on failure, exits the process
 */

const mongoose = require("mongoose");

/**
 * connectDB
 * ---------
 * Connects to MongoDB using the URI stored in environment variables.
 * Uses async/await for clean error handling.
 *
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    // Attempt to connect to MongoDB with the provided URI
    // useNewUrlParser & useUnifiedTopology are handled automatically in Mongoose 6+
    const conn = await mongoose.connect(process.env.MONGO_URI);

    // Log successful connection with the host name for confirmation
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Log the error details for debugging
    console.error(`❌ MongoDB Connection Error: ${error.message}`);

    // Exit the Node.js process with a non-zero code indicating failure
    // This prevents the server from running without a database
    process.exit(1);
  }
};

// Export so server.js can call this function during startup
module.exports = connectDB;
