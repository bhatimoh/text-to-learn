/**
 * src/main.jsx
 * ============
 * VITE ENTRY POINT - React Application Bootstrap
 *
 * Auth0Provider has been removed — authentication is bypassed for development.
 * To re-enable Auth0, wrap the app with Auth0Provider here and restore useAuth.js.
 *
 * Provider Order (outermost to innermost):
 * ──────────────────────────────────────────
 *  ChakraProvider    → Provides the Chakra UI design system and theme
 *    BrowserRouter   → Provides React Router navigation context
 *      App           → The root component with all page routing
 */

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ChakraProvider, extendTheme } from "@chakra-ui/react";
import App from "./App";
import "./index.css";

// ─── Chakra UI Custom Theme ───────────────────────────────────────────────────
const theme = extendTheme({
  config: {
    initialColorMode: "dark",
    useSystemColorMode: false,
  },
  colors: {
    brand: {
      50: "#e3f2fd",
      100: "#bbdefb",
      200: "#90caf9",
      300: "#64b5f6",
      400: "#42a5f5",
      500: "#2196f3",
      600: "#1e88e5",
      700: "#1976d2",
      800: "#1565c0",
      900: "#0d47a1",
    },
  },
  fonts: {
    heading: "Inter, system-ui, -apple-system, sans-serif",
    body: "Inter, system-ui, -apple-system, sans-serif",
    mono: "JetBrains Mono, Fira Code, Consolas, monospace",
  },
  styles: {
    global: (props) => ({
      body: {
        bg: props.colorMode === "dark" ? "gray.900" : "white",
        color: props.colorMode === "dark" ? "gray.100" : "gray.800",
      },
    }),
  },
});

// ─── Mount React Application ──────────────────────────────────────────────────
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ChakraProvider theme={theme}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ChakraProvider>
  </React.StrictMode>
);
