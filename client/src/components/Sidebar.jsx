/**
 * src/components/Sidebar.jsx
 * ===========================
 * COURSE NAVIGATION SIDEBAR
 *
 * The Sidebar appears on course and lesson pages (/courses/*).
 * It provides a persistent navigation tree showing:
 *  - Course title (links back to course overview)
 *  - All modules with expandable lesson lists
 *  - Current lesson highlighted (active state)
 *  - Lesson completion status (isEnriched indicator)
 *
 * The sidebar reads the courseId from the URL params and
 * fetches the course structure to build the navigation tree.
 *
 * Width: 280px (fixed, does not collapse on desktop)
 * Mobile: Hidden (responsive design)
 */

import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  VStack,
  Heading,
  Text,
  Flex,
  Badge,
  Spinner,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  useColorModeValue,
  Tooltip,
} from "@chakra-ui/react";
import { courseAPI } from "../utils/api";

/**
 * Sidebar
 * -------
 * Navigation sidebar showing course structure (modules + lessons).
 * Automatically fetches course data based on courseId from URL.
 */
const Sidebar = () => {
  // Get courseId from URL params (present in both /courses/:id and /courses/:id/modules/... routes)
  const { courseId, lessonId: currentLessonId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // State for course data and loading
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);

  // Theme colors
  const sidebarBg = useColorModeValue("white", "gray.900");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const activeItemBg = useColorModeValue("blue.50", "blue.900");
  const activeItemColor = useColorModeValue("blue.700", "blue.200");
  const hoverBg = useColorModeValue("gray.50", "gray.800");
  const headerBg = useColorModeValue("gray.50", "gray.800");

  // Fetch course data for sidebar navigation
  useEffect(() => {
    const fetchCourse = async () => {
      if (!courseId) return;
      try {
        const response = await courseAPI.getById(courseId);
        setCourse(response.data.course);
      } catch (err) {
        console.error("Sidebar: Failed to fetch course", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [courseId]);

  // Find the active module index based on current lesson
  const getActiveModuleIndex = () => {
    if (!course || !currentLessonId) return [0];
    for (let i = 0; i < course.modules?.length; i++) {
      const module = course.modules[i];
      if (module.lessons?.some((l) => l._id === currentLessonId)) {
        return [i]; // Return as array for Accordion defaultIndex
      }
    }
    return [0];
  };

  return (
    /*
     * Sidebar container:
     * - w="280px": Fixed width
     * - h="100%": Full height (below navbar)
     * - overflowY="auto": Scrollable if content exceeds height
     * - display={{ base: "none", md: "flex" }}: Hidden on mobile
     */
    <Box
      as="aside"
      w="280px"
      minW="280px"
      h="100%"
      bg={sidebarBg}
      borderRightWidth="1px"
      borderColor={borderColor}
      overflowY="auto"
      display={{ base: "none", md: "flex" }} // Hide on mobile
      flexDirection="column"
    >
      {/* ─── Sidebar Header ───────────────────────────────────────────── */}
      <Box
        p={4}
        borderBottomWidth="1px"
        borderColor={borderColor}
        bg={headerBg}
      >
        {loading ? (
          // Loading state: show spinner
          <Flex align="center" gap={2}>
            <Spinner size="sm" color="blue.500" />
            <Text fontSize="sm" color="gray.500">Loading...</Text>
          </Flex>
        ) : course ? (
          // Course title: clickable, links to course overview page
          <Tooltip label={course.title} placement="right">
            <Box
              cursor="pointer"
              onClick={() => navigate(`/courses/${courseId}`)}
              _hover={{ color: "blue.400" }}
              transition="color 0.15s"
            >
              <Text fontSize="xs" color="gray.400" mb={1} textTransform="uppercase">
                Course
              </Text>
              <Heading size="xs" noOfLines={2}>
                {course.title}
              </Heading>
            </Box>
          </Tooltip>
        ) : null}
      </Box>

      {/* ─── Module/Lesson Navigation Tree ───────────────────────────── */}
      {course && (
        <Box flex="1" p={2}>
          {/*
            Accordion: Each module is an expandable section.
            defaultIndex: Automatically opens the module containing the current lesson.
          */}
          <Accordion
            allowMultiple
            defaultIndex={getActiveModuleIndex()}
            reduceMotion
          >
            {course.modules?.map((module, moduleIdx) => (
              <AccordionItem
                key={module._id}
                border="none"
                mb={1}
              >
                {/* Module header button */}
                <AccordionButton
                  py={2}
                  px={3}
                  borderRadius="md"
                  _hover={{ bg: hoverBg }}
                  fontSize="xs"
                  fontWeight="semibold"
                  color="gray.500"
                  textTransform="uppercase"
                  letterSpacing="wide"
                >
                  <Flex flex="1" align="center" gap={2} textAlign="left">
                    {/* Module number */}
                    <Badge
                      colorScheme="purple"
                      variant="subtle"
                      fontSize="2xs"
                      borderRadius="full"
                    >
                      {moduleIdx + 1}
                    </Badge>
                    {/* Module title (truncated) */}
                    <Text noOfLines={1}>{module.title}</Text>
                  </Flex>
                  <AccordionIcon />
                </AccordionButton>

                {/* Lesson list for this module */}
                <AccordionPanel pb={1} px={1}>
                  <VStack spacing={0.5} align="stretch">
                    {module.lessons?.map((lesson, lessonIdx) => {
                      // Determine if this is the currently viewed lesson
                      const isActive = lesson._id === currentLessonId;

                      return (
                        <Flex
                          key={lesson._id}
                          align="center"
                          gap={2}
                          px={3}
                          py={2}
                          borderRadius="md"
                          cursor="pointer"
                          // Active lesson has blue background
                          bg={isActive ? activeItemBg : "transparent"}
                          color={isActive ? activeItemColor : "inherit"}
                          fontWeight={isActive ? "semibold" : "normal"}
                          _hover={{ bg: isActive ? activeItemBg : hoverBg }}
                          transition="background 0.15s"
                          onClick={() =>
                            navigate(
                              `/courses/${courseId}/modules/${moduleIdx}/lessons/${lesson._id}`
                            )
                          }
                        >
                          {/* Lesson number */}
                          <Text
                            fontSize="xs"
                            color={isActive ? activeItemColor : "gray.400"}
                            minW="20px"
                            fontFamily="mono"
                          >
                            {lessonIdx + 1}.
                          </Text>

                          {/* Lesson title */}
                          <Text fontSize="sm" noOfLines={2} flex="1">
                            {lesson.title}
                          </Text>

                          {/* Enriched indicator (green dot = content ready) */}
                          {lesson.isEnriched && (
                            <Box
                              w="6px"
                              h="6px"
                              borderRadius="full"
                              bg="green.400"
                              flexShrink={0}
                              title="Content ready"
                            />
                          )}
                        </Flex>
                      );
                    })}
                  </VStack>
                </AccordionPanel>
              </AccordionItem>
            ))}
          </Accordion>
        </Box>
      )}
    </Box>
  );
};

export default Sidebar;
