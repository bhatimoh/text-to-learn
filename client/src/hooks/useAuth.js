/**
 * src/hooks/useAuth.js
 * ====================
 * MOCK AUTH HOOK - Authentication Bypassed for Development
 *
 * Auth0 authentication is temporarily bypassed.
 * This hook returns a mock authenticated user so the app
 * functions fully without requiring Auth0 login.
 *
 * To restore Auth0 auth later:
 *  - Replace this file with the original Auth0 implementation
 *  - Re-add Auth0Provider in main.jsx
 *  - Restore verifyToken middleware in backend routes
 */

import { useCallback } from "react";

/**
 * useAuth
 * -------
 * Mock authentication hook — always returns an authenticated dev user.
 */
const useAuth = () => {
  // Always returns an empty string token (backend auth is also bypassed)
  const getToken = useCallback(async () => {
    return "dev-bypass-token";
  }, []);

  const login = useCallback(() => {
    console.log("[Auth Bypass] Login called — no-op in dev bypass mode");
  }, []);

  const logout = useCallback(() => {
    console.log("[Auth Bypass] Logout called — no-op in dev bypass mode");
  }, []);

  return {
    isAuthenticated: true,                    // Always authenticated
    isLoading: false,                          // Never loading
    user: {
      name: "Dev User",
      email: "dev@local.dev",
      picture: "",
      sub: "dev|local-bypass",
    },
    login,
    logout,
    getToken,
  };
};

export default useAuth;
