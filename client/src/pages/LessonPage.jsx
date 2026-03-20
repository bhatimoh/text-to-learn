/**
 * src/pages/LessonPage.jsx
 * =========================
 * LESSON PAGE - Individual Lesson Viewer
 *
 * This is the core learning page. It displays the full content of a single lesson.
 *
 * Features:
 *  1. Lazy Content Loading: If content not generated, triggers AI generation
 *  2. Rich Content Rendering: Uses LessonRenderer to display all block types
 *  3. Hinglish TTS: "Listen in Hinglish" button for audio explanation
 *  4. PDF Export: Download the lesson as a PDF
 *  5. Navigation: Previous/Next lesson navigation
 *
 * URL Pattern: /courses/:courseId/modules/:moduleIndex/lessons/:lessonId
 *
 * Lazy Loading Flow:
 *  1. Fetch lesson from DB (GET /api/lessons/:id)
 *  2. If lesson.isEnriched === false:
 *     → Show "Generating content..." spinner
 *     → Call POST /api/lessons/:id/enrich
 *     → Update state with generated content
 *  3. If lesson.isEnriched === true:
 *     → Render content immediately from DB
 */

import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  Button,
  Flex,
  Spinner,
  Alert,
  AlertIcon,
  AlertDescription,
  Badge,
  Divider,
  useColorModeValue,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Tag,
  useToast,
  Progress,
} from "@chakra-ui/react";

import { lessonAPI, ttsAPI, courseAPI } from "../utils/api";
import LessonRenderer from "../components/LessonRenderer";
import LessonPDFExporter from "../components/LessonPDFExporter";

/**
 * LessonPage
 * ----------
 * Main lesson viewer component with lazy content loading.
 */
const LessonPage = () => {
  // Extract all URL parameters
  const { courseId, moduleIndex, lessonId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  // ─── State ───────────────────────────────────────────────────────────────────
  const [lesson, setLesson] = useState(null);
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enriching, setEnriching] = useState(false);
  const [error, setError] = useState(null);

  // TTS (Text-to-Speech) state
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsText, setTtsText] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechRef = useRef(null); // Reference to SpeechSynthesisUtterance

  // Theme colors
  const bgColor = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");

  // ─── Fetch Lesson and Enrich ──────────────────────────────────────────────────
  useEffect(() => {
    const loadLesson = async () => {
      setLoading(true);
      setError(null);

      try {
        // Step 1: Fetch the lesson from the database
        const lessonResponse = await lessonAPI.getById(lessonId);
        const fetchedLesson = lessonResponse.data.lesson;

        // Step 2: Fetch course info for breadcrumb navigation
        try {
          const courseResponse = await courseAPI.getById(courseId);
          setCourse(courseResponse.data.course);
        } catch {
          // Course info is non-critical; continue without it
        }

        // Step 3: If lesson isn't enriched yet, generate content
        if (!fetchedLesson.isEnriched || !fetchedLesson.content?.length) {
          setLesson(fetchedLesson); // Set stub lesson first (shows title)
          setLoading(false);
          setEnriching(true);

          // Call the enrich endpoint to generate AI content
          const enrichResponse = await lessonAPI.enrich(lessonId);
          setLesson(enrichResponse.data.lesson);
          setEnriching(false);

          // Show success toast if content was freshly generated
          if (!enrichResponse.data.fromCache) {
            toast({
              title: "✨ Lesson content generated!",
              status: "success",
              duration: 3000,
              isClosable: true,
            });
          }
        } else {
          // Lesson is already enriched - use cached content
          setLesson(fetchedLesson);
          setLoading(false);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load lesson");
        setLoading(false);
        setEnriching(false);
      }
    };

    if (lessonId) {
      loadLesson();
    }
  }, [lessonId, courseId, toast]);

  // ─── TTS: Listen in Hinglish ──────────────────────────────────────────────────
  /**
   * handleHinglishTTS
   * -----------------
   * Generates or retrieves Hinglish translation and plays it using
   * the browser's Web Speech API (SpeechSynthesis).
   *
   * Flow:
   *  1. Call backend to get/generate Hinglish translation
   *  2. Use window.speechSynthesis to speak the text
   *  3. Show play/pause UI
   */
  const handleHinglishTTS = async () => {
    // If already speaking, stop and reset
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    // If we already have the text, just speak it
    if (ttsText) {
      speakHinglish(ttsText);
      return;
    }

    // Generate/fetch the Hinglish translation
    setTtsLoading(true);
    try {
      const response = await ttsAPI.generate(lessonId);
      const text = response.data.hinglishText;
      setTtsText(text);
      speakHinglish(text);
    } catch (err) {
      toast({
        title: "Could not generate Hinglish audio",
        description: err.response?.data?.message || err.message,
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setTtsLoading(false);
    }
  };

  /**
   * speakHinglish
   * -------------
   * Uses the browser's SpeechSynthesis API to speak text aloud.
   * @param {string} text - The Hinglish text to speak
   */
  const speakHinglish = (text) => {
    if (!window.speechSynthesis) {
      toast({
        title: "TTS not supported",
        description: "Your browser doesn't support text-to-speech",
        status: "warning",
        duration: 5000,
        isClosable: true,
      });
      return;
    }

    // Create a new SpeechSynthesisUtterance
    const utterance = new SpeechSynthesisUtterance(text);
    speechRef.current = utterance;

    // Try to use a Hindi/Indian English voice if available
    const voices = window.speechSynthesis.getVoices();
    const hindiVoice = voices.find(
      (v) => v.lang.includes("hi") || v.name.toLowerCase().includes("hindi")
    );
    if (hindiVoice) utterance.voice = hindiVoice;

    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1.0;

    // Set speaking state
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // Stop speech when component unmounts or lesson changes
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [lessonId]);

  // ─── Find Previous/Next Lessons for Navigation ────────────────────────────────
  const getNavigationLessons = () => {
    if (!course || !course.modules) return { prev: null, next: null };

    // Flatten all lessons across all modules into a single array
    const allLessons = [];
    course.modules.forEach((mod, modIdx) => {
      mod.lessons?.forEach((lesson) => {
        allLessons.push({ ...lesson, moduleIndex: modIdx });
      });
    });

    // Find current lesson index in the flattened array
    const currentIdx = allLessons.findIndex((l) => l._id === lessonId);

    return {
      prev: currentIdx > 0 ? allLessons[currentIdx - 1] : null,
      next: currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null,
    };
  };

  const { prev: prevLesson, next: nextLesson } = getNavigationLessons();

  // ─── Loading State ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <Flex justify="center" align="center" h="60vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="blue.500" thickness="4px" />
          <Text color="gray.500">Loading lesson...</Text>
        </VStack>
      </Flex>
    );
  }

  // ─── Error State ───────────────────────────────────────────────────────────────
  if (error) {
    return (
      <Container maxW="container.md" py={12}>
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button mt={4} as={Link} to={`/courses/${courseId}`} colorScheme="blue">
          ← Back to Course
        </Button>
      </Container>
    );
  }

  if (!lesson) return null;

  return (
    <Box bg={bgColor} minH="100vh">
      <Container maxW="container.lg" py={6}>

        {/* ─── Breadcrumb ─────────────────────────────────────────────── */}
        <Breadcrumb mb={4} fontSize="sm" color="gray.500">
          <BreadcrumbItem>
            <BreadcrumbLink as={Link} to="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          {course && (
            <BreadcrumbItem>
              <BreadcrumbLink as={Link} to={`/courses/${courseId}`} noOfLines={1} maxW="150px">
                {course.title}
              </BreadcrumbLink>
            </BreadcrumbItem>
          )}
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink color="blue.400" noOfLines={1} maxW="200px">
              {lesson.title}
            </BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        {/* ─── Lesson Header ───────────────────────────────────────────── */}
        <Box bg={cardBg} p={6} borderRadius="xl" shadow="sm" mb={6}
          borderWidth="1px" borderColor={borderColor}>
          <VStack align="flex-start" spacing={4}>
            <Heading size="lg">{lesson.title}</Heading>

            {/* Learning objectives */}
            {lesson.objectives && lesson.objectives.length > 0 && (
              <Box>
                <Text fontWeight="semibold" mb={2} fontSize="sm" color="gray.500">
                  🎯 Learning Objectives:
                </Text>
                <VStack align="flex-start" spacing={1}>
                  {lesson.objectives.map((obj, i) => (
                    <Text key={i} fontSize="sm" color="gray.600">
                      • {obj}
                    </Text>
                  ))}
                </VStack>
              </Box>
            )}

            {/* Action buttons */}
            <HStack spacing={3} flexWrap="wrap">
              {/* Hinglish TTS Button */}
              <Button
                size="sm"
                colorScheme={isSpeaking ? "red" : "orange"}
                variant="outline"
                isLoading={ttsLoading}
                loadingText="Translating..."
                onClick={handleHinglishTTS}
                isDisabled={!lesson.isEnriched}
              >
                {isSpeaking ? "⏹️ Stop" : "🗣️ Listen in Hinglish"}
              </Button>

              {/* PDF Export Button (only when content is ready) */}
              {lesson.isEnriched && lesson.content?.length > 0 && (
                <LessonPDFExporter lesson={lesson} />
              )}
            </HStack>
          </VStack>
        </Box>

        {/* ─── AI Generation Loading State ────────────────────────────── */}
        {enriching && (
          <Box bg={cardBg} p={6} borderRadius="xl" mb={6}
            borderWidth="1px" borderColor={borderColor}>
            <VStack spacing={4}>
              <Spinner size="lg" color="blue.500" />
              <Heading size="sm">🤖 Generating lesson content with AI...</Heading>
              <Text color="gray.500" fontSize="sm" textAlign="center">
                Gemini AI is creating comprehensive content for this lesson.
                This may take 15-30 seconds.
              </Text>
              {/* Animated progress bar */}
              <Progress size="xs" isIndeterminate w="100%" colorScheme="blue" borderRadius="full" />
            </VStack>
          </Box>
        )}

        {/* ─── Lesson Content ─────────────────────────────────────────── */}
        {lesson.isEnriched && lesson.content && lesson.content.length > 0 && (
          <Box
            bg={cardBg}
            p={6}
            borderRadius="xl"
            shadow="sm"
            mb={6}
            borderWidth="1px"
            borderColor={borderColor}
          >
            {/*
              LessonRenderer: Dynamically renders each content block.
              Blocks: heading, paragraph, code, video, mcq
            */}
            <LessonRenderer content={lesson.content} />
          </Box>
        )}

        {/* ─── Lesson Navigation (Previous / Next) ────────────────────── */}
        <Flex justify="space-between" align="center" mt={4} gap={4}>
          {/* Previous lesson button */}
          {prevLesson ? (
            <Button
              variant="outline"
              onClick={() =>
                navigate(
                  `/courses/${courseId}/modules/${prevLesson.moduleIndex}/lessons/${prevLesson._id}`
                )
              }
              leftIcon={<span>←</span>}
              flex="1"
              noOfLines={1}
            >
              {prevLesson.title}
            </Button>
          ) : (
            <Button
              variant="ghost"
              as={Link}
              to={`/courses/${courseId}`}
              leftIcon={<span>←</span>}
              flex="1"
            >
              Back to Course
            </Button>
          )}

          {/* Next lesson button */}
          {nextLesson ? (
            <Button
              colorScheme="blue"
              onClick={() =>
                navigate(
                  `/courses/${courseId}/modules/${nextLesson.moduleIndex}/lessons/${nextLesson._id}`
                )
              }
              rightIcon={<span>→</span>}
              flex="1"
              noOfLines={1}
            >
              {nextLesson.title}
            </Button>
          ) : (
            <Button
              variant="outline"
              colorScheme="green"
              as={Link}
              to={`/courses/${courseId}`}
              rightIcon={<span>🎉</span>}
              flex="1"
            >
              Course Complete!
            </Button>
          )}
        </Flex>
      </Container>
    </Box>
  );
};

export default LessonPage;
