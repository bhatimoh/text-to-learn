/**
 * src/pages/CoursePage.jsx
 * =========================
 * COURSE PAGE - Course Syllabus View
 *
 * This page displays the full course structure:
 *  - Course title and description
 *  - All modules with their lessons
 *  - Tags and metadata
 *  - Quick navigation to individual lessons
 *
 * It does NOT show lesson content (that's on LessonPage).
 * Think of this as the course catalog/overview page.
 *
 * URL Pattern: /courses/:courseId
 *
 * Data Flow:
 *  1. Extract courseId from URL params
 *  2. Fetch course with populated modules and lessons from API
 *  3. Render the course syllabus
 *  4. User clicks a lesson → navigate to LessonPage
 *
 * Note: Lesson content is loaded lazily on LessonPage
 */

import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  Badge,
  Button,
  Flex,
  Spinner,
  Alert,
  AlertIcon,
  AlertDescription,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  List,
  ListItem,
  ListIcon,
  Tag,
  Divider,
  useColorModeValue,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
} from "@chakra-ui/react";
import { courseAPI } from "../utils/api";

/**
 * CoursePage
 * ----------
 * Displays the full course syllabus with modules and lesson list.
 */
const CoursePage = () => {
  // Extract courseId from the URL: /courses/:courseId
  const { courseId } = useParams();
  const navigate = useNavigate();

  // Component state
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Theme colors
  const bgColor = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const lessonHoverBg = useColorModeValue("blue.50", "gray.700");

  /**
   * Fetch the course data when the component mounts or courseId changes.
   * Uses the public API endpoint (no auth required to view a course).
   */
  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await courseAPI.getById(courseId);
        setCourse(response.data.course);
      } catch (err) {
        if (err.response?.status === 404) {
          setError("Course not found. It may have been deleted.");
        } else {
          setError(err.response?.data?.message || "Failed to load course");
        }
      } finally {
        setLoading(false);
      }
    };

    if (courseId) {
      fetchCourse();
    }
  }, [courseId]);

  // ─── Loading State ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <Flex justify="center" align="center" h="60vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="blue.500" thickness="4px" />
          <Text color="gray.500">Loading course...</Text>
        </VStack>
      </Flex>
    );
  }

  // ─── Error State ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <Container maxW="container.md" py={12}>
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button mt={4} as={Link} to="/" colorScheme="blue">
          ← Back to Home
        </Button>
      </Container>
    );
  }

  // ─── No Data State ──────────────────────────────────────────────────────────
  if (!course) return null;

  // Calculate total lesson count
  const totalLessons = course.modules?.reduce(
    (sum, mod) => sum + (mod.lessons?.length || 0),
    0
  ) || 0;

  return (
    <Box bg={bgColor} minH="100vh">
      <Container maxW="container.lg" py={8}>

        {/* ─── Breadcrumb Navigation ──────────────────────────────────── */}
        <Breadcrumb mb={6} fontSize="sm" color="gray.500">
          <BreadcrumbItem>
            <BreadcrumbLink as={Link} to="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink color="blue.400" noOfLines={1} maxW="300px">
              {course.title}
            </BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        {/* ─── Course Header ───────────────────────────────────────────── */}
        <Box bg={cardBg} p={8} borderRadius="xl" shadow="sm" mb={8}
          borderWidth="1px" borderColor={borderColor}>
          <VStack align="flex-start" spacing={4}>
            {/* Course title */}
            <Heading size="xl">{course.title}</Heading>

            {/* Course description */}
            {course.description && (
              <Text color="gray.500" fontSize="lg">
                {course.description}
              </Text>
            )}

            {/* Course stats */}
            <HStack spacing={4} flexWrap="wrap">
              <Badge colorScheme="blue" px={3} py={1} borderRadius="full">
                📚 {course.modules?.length || 0} Modules
              </Badge>
              <Badge colorScheme="green" px={3} py={1} borderRadius="full">
                📖 {totalLessons} Lessons
              </Badge>
              <Badge colorScheme="gray" px={3} py={1} borderRadius="full">
                🗓️ {new Date(course.createdAt).toLocaleDateString()}
              </Badge>
            </HStack>

            {/* Tags */}
            {course.tags && course.tags.length > 0 && (
              <HStack spacing={2} flexWrap="wrap">
                {course.tags.map((tag) => (
                  <Tag key={tag} colorScheme="blue" variant="subtle" size="md">
                    {tag}
                  </Tag>
                ))}
              </HStack>
            )}

            {/* Start Learning button: navigates to first lesson of first module */}
            {course.modules?.length > 0 &&
              course.modules[0]?.lessons?.length > 0 && (
                <Button
                  colorScheme="blue"
                  size="lg"
                  onClick={() => {
                    const firstModule = course.modules[0];
                    const firstLesson = firstModule.lessons[0];
                    navigate(
                      `/courses/${courseId}/modules/0/lessons/${firstLesson._id}`
                    );
                  }}
                >
                  🚀 Start Learning
                </Button>
              )}
          </VStack>
        </Box>

        {/* ─── Course Syllabus (Modules + Lessons) ─────────────────────── */}
        <Heading size="md" mb={4}>📋 Course Syllabus</Heading>

        {/*
          Accordion: Each module is an expandable section.
          defaultIndex={[0]}: First module is open by default
          allowMultiple: Multiple modules can be open simultaneously
        */}
        <Accordion defaultIndex={[0]} allowMultiple>
          {course.modules?.map((module, moduleIndex) => (
            <AccordionItem
              key={module._id}
              mb={3}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="lg"
              overflow="hidden"
            >
              {/* Module Header (clickable to expand/collapse) */}
              <AccordionButton
                bg={cardBg}
                _hover={{ bg: lessonHoverBg }}
                py={4}
                px={5}
              >
                <Flex flex="1" align="center" gap={3}>
                  {/* Module number badge */}
                  <Badge
                    colorScheme="purple"
                    variant="solid"
                    borderRadius="full"
                    minW="28px"
                    textAlign="center"
                  >
                    {moduleIndex + 1}
                  </Badge>
                  {/* Module title */}
                  <Heading size="sm" textAlign="left">
                    {module.title}
                  </Heading>
                  {/* Lesson count badge */}
                  <Badge colorScheme="gray" ml="auto" mr={2}>
                    {module.lessons?.length || 0} lessons
                  </Badge>
                </Flex>
                <AccordionIcon />
              </AccordionButton>

              {/* Module Content: List of lessons */}
              <AccordionPanel pb={4} bg={cardBg} borderTopWidth="1px" borderColor={borderColor}>
                <List spacing={2}>
                  {module.lessons?.map((lesson, lessonIndex) => (
                    <ListItem key={lesson._id}>
                      {/* Each lesson is a clickable link to the LessonPage */}
                      <Flex
                        align="center"
                        p={3}
                        borderRadius="md"
                        cursor="pointer"
                        _hover={{ bg: lessonHoverBg }}
                        transition="background 0.15s"
                        onClick={() =>
                          navigate(
                            `/courses/${courseId}/modules/${moduleIndex}/lessons/${lesson._id}`
                          )
                        }
                      >
                        {/* Lesson number */}
                        <Text
                          fontSize="sm"
                          color="gray.400"
                          minW="28px"
                          fontFamily="mono"
                        >
                          {lessonIndex + 1}.
                        </Text>
                        {/* Lesson title */}
                        <Text flex="1" fontSize="sm">
                          {lesson.title}
                        </Text>
                        {/* Status indicator: enriched vs stub */}
                        {lesson.isEnriched ? (
                          <Badge colorScheme="green" variant="subtle" size="sm">
                            ✓ Ready
                          </Badge>
                        ) : (
                          <Badge colorScheme="gray" variant="subtle" size="sm">
                            Generate on open
                          </Badge>
                        )}
                      </Flex>
                    </ListItem>
                  ))}
                </List>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>

        {/* ─── Navigation Footer ──────────────────────────────────────── */}
        <Flex mt={8} justify="space-between" align="center">
          <Button variant="ghost" as={Link} to="/" leftIcon={<span>←</span>}>
            Back to Home
          </Button>
          <Text fontSize="sm" color="gray.400">
            {totalLessons} lessons · AI-Generated Course
          </Text>
        </Flex>
      </Container>
    </Box>
  );
};

export default CoursePage;
