/**
 * middlewares/authMiddleware.js
 * =============================
 * AUTH BYPASS MIDDLEWARE - Development Mode (Auth0 Disabled)
 *
 * Auth0 JWT verification is temporarily bypassed.
 * A mock "Dev User" is automatically created/found in MongoDB
 * and attached to req.user for all protected routes.
 *
 * To restore Auth0 auth later:
 *  - Replace this file with the original Auth0 JWT implementation
 *  - Re-add VITE_AUTH0_* env vars to client/.env
 *  - Re-add Auth0Provider in client/src/main.jsx
 *  - Restore useAuth.js to the original Auth0 hook
 */

const User = require("../models/User");

// Fixed dev user identifier — used to find/create the mock user in MongoDB
const DEV_AUTH0_ID = "dev|local-bypass";

/**
 * verifyToken (bypass)
 * --------------------
 * Skips JWT verification entirely.
 * Simply sets req.auth with the mock dev user's sub claim.
 */
const verifyToken = (req, res, next) => {
  req.auth = { sub: DEV_AUTH0_ID };
  next();
};

/**
 * attachUser (bypass)
 * -------------------
 * Finds or creates the dev user in MongoDB and attaches to req.user.
 * Upserts so the user always exists even on first run.
 */
const attachUser = async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { auth0Id: DEV_AUTH0_ID },
      {
        $set: {
          auth0Id: DEV_AUTH0_ID,
          email: "dev@local.dev",
          name: "Dev User",
          picture: "",
        },
      },
      { new: true, upsert: true }
    );

    req.user = user;
    next();
  } catch (error) {
    console.error("Error in bypass attachUser middleware:", error);
    next(error);
  }
};

module.exports = { verifyToken, attachUser };
