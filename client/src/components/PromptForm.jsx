/**
 * src/components/PromptForm.jsx
 * ==============================
 * COURSE GENERATION FORM
 *
 * The central UI element for generating AI-powered courses.
 * Users type a topic and click "Generate" to create a full course.
 *
 * Flow:
 *  1. User types a topic in the textarea (e.g., "Introduction to React Hooks")
 *  2. Clicks "Generate Course" button
 *  3. Component validates input (non-empty, min length)
 *  4. Gets Auth0 access token via getToken()
 *  5. Calls courseAPI.generate(token, prompt) → POST /api/courses
 *  6. Shows loading state with progress messages (AI takes 15-30 seconds)
 *  7. On success: calls onCourseGenerated(course) callback
 *  8. Parent (HomePage) navigates to the new course page
 *
 * Example Prompts:
 *  - "Introduction to Machine Learning"
 *  - "Basics of Copyright Law"
 *  - "Advanced Python Programming"
 *  - "Web Development with React"
 */

import React, { useState } from "react";
import {
  Box,
  Flex,
  Textarea,
  Button,
  VStack,
  HStack,
  Text,
  FormControl,
  FormLabel,
  FormHelperText,
  FormErrorMessage,
  useToast,
  Alert,
  AlertIcon,
  AlertDescription,
  Progress,
  Badge,
} from "@chakra-ui/react";
import useAuth from "../hooks/useAuth";
import { courseAPI } from "../utils/api";

// Example prompts to inspire users
const EXAMPLE_PROMPTS = [
  "Introduction to Machine Learning",
  "Basics of React Hooks",
  "JavaScript for Beginners",
  "Python Data Science",
  "Web3 and Blockchain Basics",
  "Digital Marketing Fundamentals",
];

// Progress messages shown during AI generation (rotates every few seconds)
const GENERATION_MESSAGES = [
  "🤖 Asking Gemini AI to design your curriculum...",
  "📚 Generating module structure...",
  "✏️ Creating lesson outlines...",
  "🔗 Linking modules and lessons...",
  "💾 Saving your course to the database...",
  "🎨 Almost there, polishing the final touches...",
];

/**
 * PromptForm
 * ----------
 * Form component for generating a new AI course.
 *
 * @param {Function} onCourseGenerated - Callback called with the new course object after generation
 */
const PromptForm = ({ onCourseGenerated }) => {
  const { isAuthenticated, getToken, login } = useAuth();
  const toast = useToast();

  // Form state
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [progressMessage, setProgressMessage] = useState("");
  const [progressIndex, setProgressIndex] = useState(0);

  // Validation
  const isPromptTooShort = prompt.trim().length > 0 && prompt.trim().length < 3;
  const isPromptEmpty = prompt.trim().length === 0;

  /**
   * startProgressMessages
   * ---------------------
   * Cycles through generation progress messages while AI is working.
   * Returns a cleanup function to stop the interval.
   */
  const startProgressMessages = () => {
    let index = 0;
    setProgressMessage(GENERATION_MESSAGES[0]);

    const interval = setInterval(() => {
      index = (index + 1) % GENERATION_MESSAGES.length;
      setProgressMessage(GENERATION_MESSAGES[index]);
    }, 4000); // Rotate message every 4 seconds

    // Return cleanup function
    return () => clearInterval(interval);
  };

  /**
   * handleGenerate
   * --------------
   * Main handler for course generation form submission.
   * Validates, authenticates, calls API, handles response.
   */
  const handleGenerate = async (e) => {
    e.preventDefault(); // Prevent default form submission

    // If not authenticated, prompt login
    if (!isAuthenticated) {
      login();
      return;
    }

    // Validate input
    if (isPromptEmpty || isPromptTooShort) {
      toast({
        title: "Please enter a valid topic",
        description: "Your prompt must be at least 3 characters long",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsGenerating(true);
    setError(null);

    // Start rotating progress messages
    const stopMessages = startProgressMessages();

    try {
      // Get Auth0 access token for the protected API call
      const token = await getToken();

      // Call the backend API to generate the course
      // This triggers: Gemini AI → MongoDB persistence → Response
      const response = await courseAPI.generate(token, prompt.trim());
      const newCourse = response.data.course;

      // Show success notification
      toast({
        title: "🎉 Course generated successfully!",
        description: `"${newCourse.title}" is ready to explore`,
        status: "success",
        duration: 5000,
        isClosable: true,
      });

      // Clear the form
      setPrompt("");

      // Notify parent to navigate to the new course
      onCourseGenerated(newCourse);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to generate course. Please try again.";

      setError(message);

      toast({
        title: "Course generation failed",
        description: message,
        status: "error",
        duration: 7000,
        isClosable: true,
      });
    } finally {
      setIsGenerating(false);
      stopMessages();
      setProgressMessage("");
    }
  };

  /**
   * handleExampleClick
   * ------------------
   * Fills the textarea with an example prompt when clicked.
   * @param {string} examplePrompt - The example text
   */
  const handleExampleClick = (examplePrompt) => {
    setPrompt(examplePrompt);
  };

  return (
    <Box as="form" onSubmit={handleGenerate}>
      <VStack spacing={4} align="stretch">

        {/* ─── Topic Input ────────────────────────────────────────────── */}
        <FormControl isInvalid={isPromptTooShort}>
          <FormLabel fontWeight="semibold">
            What do you want to learn today?
          </FormLabel>

          {/* Multi-line textarea for the topic prompt */}
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Introduction to Machine Learning, Basics of React Hooks, Python for Data Science..."
            rows={3}
            resize="vertical"
            focusBorderColor="blue.400"
            isDisabled={isGenerating}
            fontSize="md"
            maxLength={200} // Prevent extremely long prompts
          />

          {/* Character counter and help text */}
          <Flex justify="space-between" mt={1}>
            {isPromptTooShort ? (
              <FormErrorMessage>
                Topic must be at least 3 characters
              </FormErrorMessage>
            ) : (
              <FormHelperText>
                Be specific for better results (e.g., "Advanced React Hooks for Performance Optimization")
              </FormHelperText>
            )}
            <Text fontSize="xs" color="gray.400">
              {prompt.length}/200
            </Text>
          </Flex>
        </FormControl>

        {/* ─── Example Prompts ────────────────────────────────────────── */}
        <Box>
          <Text fontSize="xs" color="gray.500" mb={2}>
            💡 Try an example:
          </Text>
          <HStack flexWrap="wrap" spacing={2}>
            {EXAMPLE_PROMPTS.map((example) => (
              <Badge
                key={example}
                colorScheme="blue"
                variant="outline"
                px={3}
                py={1}
                cursor="pointer"
                borderRadius="full"
                fontSize="xs"
                onClick={() => handleExampleClick(example)}
                _hover={{ bg: "blue.50", color: "blue.600" }}
                transition="all 0.15s"
              >
                {example}
              </Badge>
            ))}
          </HStack>
        </Box>

        {/* ─── Error Display ──────────────────────────────────────────── */}
        {error && (
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            <AlertDescription fontSize="sm">{error}</AlertDescription>
          </Alert>
        )}

        {/* ─── Progress Bar (during generation) ──────────────────────── */}
        {isGenerating && (
          <Box>
            <Progress
              size="xs"
              isIndeterminate
              colorScheme="blue"
              borderRadius="full"
              mb={2}
            />
            <Text fontSize="sm" color="gray.500" textAlign="center">
              {progressMessage}
            </Text>
          </Box>
        )}

        {/* ─── Generate Button ────────────────────────────────────────── */}
        <Button
          type="submit"
          colorScheme="blue"
          size="lg"
          isLoading={isGenerating}
          loadingText="Generating Course..."
          isDisabled={isPromptEmpty || isPromptTooShort}
          w="100%"
          fontSize="md"
        >
          {isAuthenticated ? "🚀 Generate Course" : "🔑 Login to Generate"}
        </Button>

        {/* Generation time warning */}
        {!isGenerating && (
          <Text fontSize="xs" color="gray.400" textAlign="center">
            ⏱️ Course generation typically takes 15-30 seconds
          </Text>
        )}
      </VStack>
    </Box>
  );
};

export default PromptForm;
