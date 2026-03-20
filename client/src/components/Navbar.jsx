/**
 * src/components/Navbar.jsx
 * ==========================
 * TOP NAVIGATION BAR - Persistent Header
 *
 * The Navbar is always visible at the top of every page.
 * It contains:
 *  - Logo / Brand name (links to home)
 *  - Color mode toggle (dark/light)
 *  - Authentication buttons (Login / User Avatar + Logout)
 *
 * Fixed Positioning:
 *  The Navbar is fixed at the top (position: fixed) so it stays
 *  visible while the user scrolls. The main content area has
 *  paddingTop="64px" to avoid being hidden behind the navbar.
 */

import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Box,
  Flex,
  Heading,
  Button,
  HStack,
  Text,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  IconButton,
  useColorMode,
  useColorModeValue,
  Badge,
} from "@chakra-ui/react";
import useAuth from "../hooks/useAuth";

/**
 * Navbar
 * ------
 * Fixed top navigation bar with branding, auth controls, and theme toggle.
 */
const Navbar = () => {
  // Access auth state and actions from our custom hook
  const { isAuthenticated, isLoading, user, login, logout } = useAuth();

  // Chakra UI color mode (dark/light) and toggle function
  const { colorMode, toggleColorMode } = useColorMode();
  const navigate = useNavigate();

  // Responsive color values for dark/light mode
  const navBg = useColorModeValue("white", "gray.900");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const logoColor = useColorModeValue("blue.600", "blue.300");

  return (
    /*
     * Fixed navbar container:
     * - position="fixed": Stays at top while scrolling
     * - zIndex={100}: Appears above all other content
     * - w="100%": Full viewport width
     * - borderBottom: Subtle separator from content
     */
    <Box
      as="nav"
      position="fixed"
      top={0}
      left={0}
      right={0}
      h="64px"
      bg={navBg}
      borderBottomWidth="1px"
      borderColor={borderColor}
      zIndex={100}
      shadow="sm"
    >
      {/* Inner flex container for layout */}
      <Flex
        h="100%"
        px={6}
        align="center"
        justify="space-between"
        maxW="1400px"
        mx="auto"
      >
        {/* ─── Left: Brand Logo ─────────────────────────────────── */}
        <HStack spacing={2} cursor="pointer" onClick={() => navigate("/")}>
          {/* Emoji logo */}
          <Text fontSize="xl">📚</Text>
          {/* Brand name */}
          <Heading
            size="md"
            color={logoColor}
            letterSpacing="tight"
          >
            Text-to-Learn
          </Heading>
          {/* Beta badge */}
          <Badge colorScheme="blue" variant="subtle" fontSize="xs">
            AI
          </Badge>
        </HStack>

        {/* ─── Right: Controls ──────────────────────────────────── */}
        <HStack spacing={3}>
          {/* Dark/Light mode toggle button */}
          <IconButton
            aria-label={`Switch to ${colorMode === "light" ? "dark" : "light"} mode`}
            icon={<span>{colorMode === "light" ? "🌙" : "☀️"}</span>}
            onClick={toggleColorMode}
            variant="ghost"
            size="sm"
          />

          {/* Auth Loading: Show spinner while Auth0 initializes */}
          {isLoading && (
            <Button isLoading size="sm" variant="ghost">
              Loading
            </Button>
          )}

          {/* Not Authenticated: Show Login button */}
          {!isLoading && !isAuthenticated && (
            <Button
              colorScheme="blue"
              size="sm"
              onClick={() => login()}
              px={6}
            >
              Login
            </Button>
          )}

          {/* Authenticated: Show user avatar with dropdown menu */}
          {!isLoading && isAuthenticated && (
            <Menu>
              {/*
               * MenuButton: The clickable avatar that opens the dropdown.
               * Shows the user's profile picture or initials.
               */}
              <MenuButton>
                <Avatar
                  size="sm"
                  name={user?.name}
                  src={user?.picture}
                  cursor="pointer"
                  border="2px solid"
                  borderColor="blue.400"
                />
              </MenuButton>

              {/* Dropdown menu items */}
              <MenuList zIndex={200}>
                {/* User info header */}
                <Box px={3} py={2}>
                  <Text fontWeight="semibold" fontSize="sm">
                    {user?.name}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    {user?.email}
                  </Text>
                </Box>
                <MenuDivider />

                {/* Navigation links */}
                <MenuItem
                  icon={<span>🏠</span>}
                  onClick={() => navigate("/")}
                  fontSize="sm"
                >
                  My Dashboard
                </MenuItem>

                <MenuDivider />

                {/* Logout option */}
                <MenuItem
                  icon={<span>🚪</span>}
                  onClick={logout}
                  color="red.400"
                  fontSize="sm"
                >
                  Logout
                </MenuItem>
              </MenuList>
            </Menu>
          )}
        </HStack>
      </Flex>
    </Box>
  );
};

export default Navbar;
