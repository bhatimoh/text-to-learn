/**
 * src/App.jsx
 * ===========
 * ROOT APPLICATION COMPONENT - Routing and Layout
 *
 * This is the top-level React component that defines the application's
 * routing structure and persistent layout (Navbar + Sidebar).
 *
 * Architecture:
 * ─────────────
 *  App renders:
 *   ├── Navbar (always visible at the top)
 *   └── Main content area
 *       ├── Sidebar (visible when user is logged in)
 *       └── <Routes> (renders the current page based on URL)
 *           ├── / → HomePage
 *           ├── /courses/:courseId → CoursePage
 *           ├── /courses/:courseId/modules/:moduleIndex/lessons/:lessonId → LessonPage
 *           └── /login → Handled by Auth0 redirect
 *
 * Route Strategy:
 *  - Public routes: /courses/:id, / (anyone can browse)
 *  - Protected routes: Course creation (handled by prompting login in components)
 *  - Auth0 handles login/logout via redirects (no dedicated login page needed)
 *
 * Layout Pattern:
 *  - Navbar: Fixed top bar with logo, user avatar, login/logout
 *  - Sidebar: Left navigation showing course structure (visible on course/lesson pages)
 *  - Main: Right panel that renders page content
 *
 * Uses React Router v6 features:
 *  - <Routes> and <Route> for declarative routing
 *  - useLocation() for layout logic based on current path
 */

import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Box, Flex, useColorModeValue } from "@chakra-ui/react";

// Import page-level components
import HomePage from "./pages/HomePage";
import CoursePage from "./pages/CoursePage";
import LessonPage from "./pages/LessonPage";
import NotFoundPage from "./pages/NotFoundPage";

// Import layout components
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

/**
 * App
 * ---
 * Root component defining the application layout and route structure.
 *
 * Layout Behavior:
 *  - Navbar is always visible at the top
 *  - Sidebar is shown only on course and lesson pages (/courses/*)
 *  - Content area is to the right of the sidebar (or full-width on home page)
 *
 * @returns {JSX.Element} The application shell with routing
 */
const App = () => {
  // Get the current URL path to conditionally show/hide the sidebar
  const location = useLocation();

  // Show sidebar only when user is on a course or lesson page
  // e.g., /courses/abc123 or /courses/abc123/modules/0/lessons/def456
  const showSidebar = location.pathname.startsWith("/courses/");

  // Background color for the main content area
  const bgColor = useColorModeValue("gray.50", "gray.900");

  return (
    // Full viewport height flex container
    <Box minH="100vh" bg={bgColor}>
      {/*
        Navbar: Persistent top navigation bar
        Contains: Logo, search, auth buttons, color mode toggle
        Always visible regardless of current route
      */}
      <Navbar />

      {/*
        Main layout container below the navbar
        Uses flexbox: Sidebar (fixed width left) + Content (flexible right)
      */}
      <Flex
        // Leave space for the Navbar (height: 64px)
        pt="64px"
        h="calc(100vh - 64px)"
      >
        {/*
          Sidebar: Left navigation panel
          Only rendered on course and lesson detail pages
          Shows: Course title, module list, lesson list with progress
        */}
        {showSidebar && <Sidebar />}

        {/*
          Main content area: Right side where pages render
          Takes up remaining width after sidebar (or full width on home)
          Scrollable independently from the sidebar
        */}
        <Box
          flex="1"
          overflowY="auto"   // Allow vertical scrolling for long content
          overflowX="hidden" // Prevent horizontal scroll
        >
          {/*
            Routes: React Router v6 route definitions
            Each <Route> maps a URL pattern to a page component.
            The first matching route is rendered.
          */}
          <Routes>
            {/*
              Home Page: "/"
              Shows the course creation form (PromptForm) and user's course library
              Public - anyone can visit, but course creation requires login
            */}
            <Route path="/" element={<HomePage />} />

            {/*
              Course Page: "/courses/:courseId"
              Shows the full course syllabus (all modules and lesson titles)
              Public - anyone can view a course by ID
              :courseId maps to the MongoDB ObjectId of the course
            */}
            <Route path="/courses/:courseId" element={<CoursePage />} />

            {/*
              Lesson Page: "/courses/:courseId/modules/:moduleIndex/lessons/:lessonId"
              Shows the detailed lesson content (after AI generation)
              :courseId   - MongoDB ObjectId of the parent course
              :moduleIndex - Index of the module in the course (for sidebar context)
              :lessonId   - MongoDB ObjectId of the lesson
              Public - anyone can view a lesson
            */}
            <Route
              path="/courses/:courseId/modules/:moduleIndex/lessons/:lessonId"
              element={<LessonPage />}
            />

            {/*
              404 Not Found Page: Catches all unmatched routes
              Shows a friendly error message with a link back to home
            */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Box>
      </Flex>
    </Box>
  );
};

export default App;
