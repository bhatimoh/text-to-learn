/**
 * src/pages/HomePage.jsx
 * =======================
 * HOME PAGE - Course Creation and Library
 *
 * This is the main landing page of the application.
 * It serves two purposes:
 *  1. Course Creation: Shows PromptForm for logged-in users to generate new courses
 *  2. Course Library: Shows the user's previously generated courses
 *
 * For unauthenticated users:
 *  - Shows a hero section with app description
 *  - Shows a login prompt to get started
 *
 * For authenticated users:
 *  - Shows the PromptForm to generate a new course
 *  - Shows their course library (courses they've created)
 *  - Shows a loading state while courses are being fetched
 *
 * Data Flow:
 *  1. Component mounts → if authenticated, fetch user's courses
 *  2. User submits prompt → PromptForm handles generation
 *  3. On success → navigate to the new course page
 *  4. Course library refreshes after new course is created
 */

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  SimpleGrid,
  Card,
  CardBody,
  CardHeader,
  Badge,
  Button,
  Flex,
  Icon,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  HStack,
  Tag,
  useColorModeValue,
  Divider,
  IconButton,
  useToast,
} from "@chakra-ui/react";

// Import custom components
import PromptForm from "../components/PromptForm";
import useAuth from "../hooks/useAuth";
import { courseAPI } from "../utils/api";

/**
 * CourseCard
 * ----------
 * A card component displaying a course summary in the library.
 * Shows course title, description, module count, and creation date.
 * Clicking navigates to the full course page.
 *
 * @param {Object} course - The course object from MongoDB
 * @param {Function} onDelete - Callback to delete this course
 * @param {string} token - Auth0 token for delete operation
 */
const CourseCard = ({ course, onDelete, token }) => {
  const navigate = useNavigate();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const [isDeleting, setIsDeleting] = useState(false);
  const toast = useToast();

  // Calculate total lesson count across all modules
  const totalLessons = course.modules?.reduce(
    (sum, mod) => sum + (mod.lessons?.length || 0),
    0
  ) || 0;

  /**
   * handleDelete
   * ------------
   * Deletes this course after user confirmation.
   * Calls the parent onDelete callback to refresh the library.
   */
  const handleDelete = async (e) => {
    // Prevent the card click from navigating to course page
    e.stopPropagation();

    // Simple confirmation dialog
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    try {
      await courseAPI.delete(token, course._id);
      toast({
        title: "Course deleted",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      onDelete(course._id); // Notify parent to remove from list
    } catch (error) {
      toast({
        title: "Failed to delete course",
        description: error.response?.data?.message || error.message,
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card
      bg={cardBg}
      borderColor={borderColor}
      borderWidth="1px"
      cursor="pointer"
      onClick={() => navigate(`/courses/${course._id}`)}
      // Hover effect: lift the card with shadow
      _hover={{
        transform: "translateY(-2px)",
        shadow: "lg",
        borderColor: "brand.500",
      }}
      transition="all 0.2s ease"
      className="fade-in-up"
    >
      <CardHeader pb={2}>
        <Flex justify="space-between" align="flex-start">
          <Heading size="sm" noOfLines={2} flex="1" mr={2}>
            {course.title}
          </Heading>
          {/* Delete button - only shown to course creator */}
          <IconButton
            aria-label="Delete course"
            icon={<span>🗑️</span>}
            size="xs"
            variant="ghost"
            colorScheme="red"
            isLoading={isDeleting}
            onClick={handleDelete}
          />
        </Flex>
      </CardHeader>
      <CardBody pt={0}>
        {/* Course description (truncated to 2 lines) */}
        {course.description && (
          <Text fontSize="sm" color="gray.500" noOfLines={2} mb={3}>
            {course.description}
          </Text>
        )}

        {/* Tags */}
        {course.tags && course.tags.length > 0 && (
          <HStack spacing={1} mb={3} flexWrap="wrap">
            {course.tags.slice(0, 3).map((tag) => (
              <Tag key={tag} size="sm" colorScheme="blue" variant="subtle">
                {tag}
              </Tag>
            ))}
          </HStack>
        )}

        {/* Stats: modules and lessons count */}
        <Flex justify="space-between" align="center">
          <HStack spacing={3}>
            <Badge colorScheme="purple" variant="subtle">
              {course.modules?.length || 0} modules
            </Badge>
            <Badge colorScheme="green" variant="subtle">
              {totalLessons} lessons
            </Badge>
          </HStack>
          {/* Creation date */}
          <Text fontSize="xs" color="gray.400">
            {new Date(course.createdAt).toLocaleDateString()}
          </Text>
        </Flex>
      </CardBody>
    </Card>
  );
};

/**
 * HomePage
 * --------
 * Main home page component.
 */
const HomePage = () => {
  const { isAuthenticated, isLoading: authLoading, user, getToken, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  // State for the user's course library
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState(null);

  const bgColor = useColorModeValue("gray.50", "gray.900");
  const heroBg = useColorModeValue("blue.50", "gray.800");
  const sectionBg = useColorModeValue("white", "gray.800");

  /**
   * fetchMyCourses
   * --------------
   * Fetches the authenticated user's course library from the backend.
   * Called on component mount and after new course creation.
   */
  const fetchMyCourses = useCallback(async () => {
    if (!isAuthenticated) return;

    setCoursesLoading(true);
    setCoursesError(null);

    try {
      const token = await getToken();
      const response = await courseAPI.getMyCourses(token);
      setCourses(response.data.courses || []);
    } catch (error) {
      setCoursesError(
        error.response?.data?.message || "Failed to load your courses"
      );
    } finally {
      setCoursesLoading(false);
    }
  }, [isAuthenticated, getToken]);

  // Fetch courses when user authenticates
  useEffect(() => {
    if (isAuthenticated) {
      fetchMyCourses();
    }
  }, [isAuthenticated, fetchMyCourses]);

  /**
   * handleCourseGenerated
   * ---------------------
   * Callback called by PromptForm after successful course generation.
   * Navigates to the new course page and refreshes the library.
   *
   * @param {Object} course - The newly generated course object
   */
  const handleCourseGenerated = (course) => {
    // Navigate immediately to the new course page
    navigate(`/courses/${course._id}`);
    // Also refresh the library (will happen in background)
    fetchMyCourses();
  };

  /**
   * handleCourseDeleted
   * -------------------
   * Removes a deleted course from the local state.
   * @param {string} courseId - The ID of the deleted course
   */
  const handleCourseDeleted = (courseId) => {
    setCourses((prev) => prev.filter((c) => c._id !== courseId));
  };

  // Show loading spinner while Auth0 initializes
  if (authLoading) {
    return (
      <Flex justify="center" align="center" h="60vh">
        <Spinner size="xl" color="brand.500" />
      </Flex>
    );
  }

  return (
    <Box bg={bgColor} minH="100vh">
      {/* ─── Hero Section ─────────────────────────────────────────────── */}
      <Box bg={heroBg} py={16} px={4}>
        <Container maxW="container.lg">
          <VStack spacing={6} textAlign="center">
            {/* App icon and title */}
            <Text fontSize="5xl">📚</Text>
            <Heading
              size="2xl"
              bgGradient="linear(to-r, brand.500, cyan.400)"
              bgClip="text"
            >
              Text-to-Learn
            </Heading>
            <Heading size="lg" fontWeight="normal" color="gray.500">
              AI-Powered Course Generator
            </Heading>
            <Text fontSize="xl" color="gray.500" maxW="600px">
              Transform any topic into a complete, structured online course
              with modules, lessons, videos, and interactive quizzes — powered
              by Google Gemini AI.
            </Text>

            {/* Feature badges */}
            <HStack spacing={3} flexWrap="wrap" justify="center">
              {[
                "🤖 AI-Generated Content",
                "📺 YouTube Videos",
                "🧠 Interactive Quizzes",
                "📄 PDF Export",
                "🗣️ Hinglish Audio",
              ].map((feature) => (
                <Badge
                  key={feature}
                  colorScheme="blue"
                  variant="subtle"
                  px={3}
                  py={1}
                  borderRadius="full"
                  fontSize="sm"
                >
                  {feature}
                </Badge>
              ))}
            </HStack>
          </VStack>
        </Container>
      </Box>

      {/* ─── Course Generation Section ────────────────────────────────── */}
      <Container maxW="container.md" py={12}>
        {isAuthenticated ? (
          /* Show prompt form for logged-in users */
          <Box bg={sectionBg} p={8} borderRadius="xl" shadow="md">
            <VStack spacing={4} mb={6}>
              <Heading size="md">
                👋 Welcome, {user?.name?.split(" ")[0] || "there"}!
              </Heading>
              <Text color="gray.500" textAlign="center">
                Enter any topic below to generate a complete course with
                modules, lessons, and quizzes.
              </Text>
            </VStack>

            {/* PromptForm: The main course generation form */}
            <PromptForm onCourseGenerated={handleCourseGenerated} />
          </Box>
        ) : (
          /* Show login prompt for unauthenticated users */
          <Box bg={sectionBg} p={8} borderRadius="xl" shadow="md" textAlign="center">
            <VStack spacing={6}>
              <Text fontSize="4xl">🚀</Text>
              <Heading size="lg">Get Started Today</Heading>
              <Text color="gray.500">
                Log in to generate your first AI-powered course.
                It's completely free!
              </Text>
              <Button
                colorScheme="blue"
                size="lg"
                onClick={() => login()}
                px={10}
              >
                Login / Sign Up
              </Button>
            </VStack>
          </Box>
        )}
      </Container>

      {/* ─── Course Library Section ───────────────────────────────────── */}
      {isAuthenticated && (
        <Container maxW="container.xl" pb={12}>
          <Divider mb={8} />

          <Flex justify="space-between" align="center" mb={6}>
            <Heading size="md">
              📖 Your Courses
              {courses.length > 0 && (
                <Badge ml={2} colorScheme="blue" variant="solid">
                  {courses.length}
                </Badge>
              )}
            </Heading>
            <Button
              size="sm"
              variant="ghost"
              onClick={fetchMyCourses}
              isLoading={coursesLoading}
            >
              Refresh
            </Button>
          </Flex>

          {/* Loading state */}
          {coursesLoading && (
            <Flex justify="center" py={8}>
              <VStack>
                <Spinner color="brand.500" />
                <Text color="gray.500">Loading your courses...</Text>
              </VStack>
            </Flex>
          )}

          {/* Error state */}
          {coursesError && (
            <Alert status="error" borderRadius="md" mb={4}>
              <AlertIcon />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{coursesError}</AlertDescription>
            </Alert>
          )}

          {/* Empty state: No courses yet */}
          {!coursesLoading && !coursesError && courses.length === 0 && (
            <Box textAlign="center" py={12} color="gray.500">
              <Text fontSize="3xl" mb={4}>🎓</Text>
              <Text fontSize="lg">No courses yet!</Text>
              <Text>Generate your first course using the form above.</Text>
            </Box>
          )}

          {/* Course grid - rendered using SyncCourseCard to handle async token retrieval */}
          {!coursesLoading && courses.length > 0 && (
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
              {courses.map((course) => (
                <SyncCourseCard
                  key={course._id}
                  course={course}
                  onDelete={handleCourseDeleted}
                  getToken={getToken}
                />
              ))}
            </SimpleGrid>
          )}
        </Container>
      )}
    </Box>
  );
};

/**
 * SyncCourseCard
 * --------------
 * A synchronous wrapper for CourseCard that handles token retrieval internally.
 * This avoids async functions directly in JSX map.
 */
const SyncCourseCard = ({ course, onDelete, getToken }) => {
  const [token, setToken] = useState("");
  const navigate = useNavigate();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const [isDeleting, setIsDeleting] = useState(false);
  const toast = useToast();

  // Get token on mount
  useEffect(() => {
    getToken().then(setToken).catch(() => {});
  }, [getToken]);

  const totalLessons = course.modules?.reduce(
    (sum, mod) => sum + (mod.lessons?.length || 0),
    0
  ) || 0;

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) return;
    setIsDeleting(true);
    try {
      await courseAPI.delete(token, course._id);
      toast({ title: "Course deleted", status: "success", duration: 3000, isClosable: true });
      onDelete(course._id);
    } catch (error) {
      toast({ title: "Failed to delete", description: error.response?.data?.message || error.message, status: "error", duration: 5000, isClosable: true });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card
      bg={cardBg}
      borderColor={borderColor}
      borderWidth="1px"
      cursor="pointer"
      onClick={() => navigate(`/courses/${course._id}`)}
      _hover={{ transform: "translateY(-2px)", shadow: "lg", borderColor: "brand.500" }}
      transition="all 0.2s ease"
      className="fade-in-up"
    >
      <CardHeader pb={2}>
        <Flex justify="space-between" align="flex-start">
          <Heading size="sm" noOfLines={2} flex="1" mr={2}>{course.title}</Heading>
          <IconButton aria-label="Delete course" icon={<span>🗑️</span>} size="xs" variant="ghost" colorScheme="red" isLoading={isDeleting} onClick={handleDelete} />
        </Flex>
      </CardHeader>
      <CardBody pt={0}>
        {course.description && (
          <Text fontSize="sm" color="gray.500" noOfLines={2} mb={3}>{course.description}</Text>
        )}
        {course.tags && course.tags.length > 0 && (
          <HStack spacing={1} mb={3} flexWrap="wrap">
            {course.tags.slice(0, 3).map((tag) => (
              <Tag key={tag} size="sm" colorScheme="blue" variant="subtle">{tag}</Tag>
            ))}
          </HStack>
        )}
        <Flex justify="space-between" align="center">
          <HStack spacing={3}>
            <Badge colorScheme="purple" variant="subtle">{course.modules?.length || 0} modules</Badge>
            <Badge colorScheme="green" variant="subtle">{totalLessons} lessons</Badge>
          </HStack>
          <Text fontSize="xs" color="gray.400">{new Date(course.createdAt).toLocaleDateString()}</Text>
        </Flex>
      </CardBody>
    </Card>
  );
};

export default HomePage;
