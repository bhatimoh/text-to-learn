/**
 * vite.config.js
 * ==============
 * VITE BUILD TOOL CONFIGURATION
 *
 * Vite is a next-generation frontend build tool that provides:
 *  - Lightning-fast HMR (Hot Module Replacement) during development
 *  - Optimized production builds via Rollup
 *  - Native ESM support
 *
 * Key Configuration:
 *
 *  1. @vitejs/plugin-react:
 *     Enables React Fast Refresh (HMR without losing component state),
 *     JSX transformation, and automatic React imports.
 *
 *  2. server.proxy:
 *     During development, proxies /api requests to the Express backend.
 *     This avoids CORS issues when both servers run on different ports.
 *     Frontend: http://localhost:5173
 *     Backend:  http://localhost:5000
 *     Request: /api/courses → http://localhost:5000/api/courses
 *
 *  3. resolve.alias:
 *     Creates path aliases so you can import components like:
 *     import { Sidebar } from "@/components/Sidebar"
 *     instead of relative paths like:
 *     import { Sidebar } from "../../components/Sidebar"
 */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  // plugins: Extend Vite's functionality with plugins
  plugins: [
    // React plugin: Enables JSX transform and Fast Refresh (instant HMR for React)
    react(),
  ],

  // resolve: Module resolution configuration
  resolve: {
    alias: {
      // Create "@" as an alias for the "/src" directory
      // This allows clean imports: import Button from "@/components/Button"
      "@": path.resolve(__dirname, "./src"),
    },
  },

  // server: Development server configuration
  server: {
    // port: Port for the Vite development server (default is 5173)
    port: 5173,

    // proxy: Redirect API calls to the Express backend during development
    // This solves CORS issues by making API calls appear to come from the same origin
    proxy: {
      // Any request starting with "/api" will be proxied
      "/api": {
        // The target backend server URL
        target: "http://localhost:5000",
        // changeOrigin: Changes the Origin header to match the target
        // Required for virtual-hosted sites
        changeOrigin: true,
      },
    },
  },

  // build: Production build configuration
  build: {
    // outDir: Output directory for the production build
    outDir: "dist",
    // sourcemap: Generate source maps for debugging production builds
    sourcemap: false,
    // chunkSizeWarningLimit: Increase warning threshold for large bundles
    chunkSizeWarningLimit: 1600,
  },
});
