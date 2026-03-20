/**
 * src/components/blocks/MCQBlock.jsx
 * ====================================
 * MCQ BLOCK - Interactive Multiple Choice Question
 *
 * Renders a quiz question with multiple choice options.
 * Users click an option to see if they're correct.
 *
 * Features:
 *  - Interactive option selection
 *  - Correct/incorrect visual feedback (green/red)
 *  - Explanation shown after answering
 *  - Reset button to try again
 *
 * @param {number} questionNumber - Display number (e.g., 1, 2, 3)
 * @param {string} question - The question text
 * @param {string[]} options - Array of answer option strings
 * @param {number} correctAnswerIndex - Zero-based index of correct answer
 * @param {string} explanation - Explanation shown after answering
 */
import React, { useState } from "react";
import {
  Box,
  Text,
  VStack,
  HStack,
  Badge,
  Button,
  Flex,
  Collapse,
  useColorModeValue,
} from "@chakra-ui/react";

const MCQBlock = ({
  questionNumber,
  question,
  options = [],
  correctAnswerIndex,
  explanation,
}) => {
  // Track which option the user selected (-1 = none)
  const [selectedIndex, setSelectedIndex] = useState(-1);
  // Whether the user has submitted an answer
  const [answered, setAnswered] = useState(false);

  const cardBg = useColorModeValue("blue.50", "gray.800");
  const borderColor = useColorModeValue("blue.200", "blue.700");

  /**
   * handleSelect
   * ------------
   * Called when user clicks an answer option.
   * Only allowed if not already answered.
   */
  const handleSelect = (index) => {
    if (answered) return; // Lock selection after answering
    setSelectedIndex(index);
    setAnswered(true); // Lock answer and show feedback
  };

  /**
   * handleReset
   * -----------
   * Resets the question so the user can try again.
   */
  const handleReset = () => {
    setSelectedIndex(-1);
    setAnswered(false);
  };

  /**
   * getOptionStyle
   * --------------
   * Returns background and border color for each option based on state:
   *  - Not answered: default neutral style
   *  - Answered, correct option: green background
   *  - Answered, selected wrong option: red background
   *  - Answered, other options: dimmed
   */
  const getOptionStyle = (index) => {
    if (!answered) {
      // Not answered yet
      return {
        bg: useColorModeValue ? "transparent" : "transparent",
        borderColor: useColorModeValue ? "gray.200" : "gray.600",
        cursor: "pointer",
      };
    }

    if (index === correctAnswerIndex) {
      // Always show correct answer in green after submission
      return {
        bg: "green.100",
        borderColor: "green.400",
        cursor: "default",
      };
    }

    if (index === selectedIndex) {
      // Wrong selection in red
      return {
        bg: "red.100",
        borderColor: "red.400",
        cursor: "default",
      };
    }

    // Other options: slightly dimmed
    return {
      bg: "transparent",
      borderColor: "gray.200",
      opacity: 0.5,
      cursor: "default",
    };
  };

  // Check if user answered correctly
  const isCorrect = answered && selectedIndex === correctAnswerIndex;

  return (
    <Box
      p={4}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      bg={cardBg}
    >
      {/* ─── Question Header ─────────────────────────────────────── */}
      <Flex align="flex-start" gap={3} mb={3}>
        {/* Question number badge */}
        <Badge
          colorScheme="purple"
          variant="solid"
          borderRadius="full"
          px={2}
          flexShrink={0}
          mt={0.5}
        >
          Q{questionNumber}
        </Badge>
        {/* Question text */}
        <Text fontWeight="semibold" fontSize="md">
          {question}
        </Text>
      </Flex>

      {/* ─── Answer Options ──────────────────────────────────────── */}
      <VStack spacing={2} align="stretch" mb={answered ? 3 : 0}>
        {options.map((option, index) => {
          const isSelected = selectedIndex === index;
          const isCorrectOption = index === correctAnswerIndex;

          return (
            <Box
              key={index}
              px={4}
              py={3}
              borderRadius="md"
              border="1px solid"
              borderColor={
                !answered
                  ? "gray.300"
                  : isCorrectOption
                  ? "green.400"
                  : isSelected
                  ? "red.400"
                  : "gray.200"
              }
              bg={
                !answered
                  ? "transparent"
                  : isCorrectOption
                  ? "green.50"
                  : isSelected
                  ? "red.50"
                  : "transparent"
              }
              opacity={answered && !isSelected && !isCorrectOption ? 0.6 : 1}
              cursor={answered ? "default" : "pointer"}
              onClick={() => handleSelect(index)}
              _hover={
                !answered
                  ? { borderColor: "blue.400", bg: "blue.50" }
                  : {}
              }
              transition="all 0.15s"
            >
              <Flex align="center" gap={3}>
                {/* Option letter (A, B, C, D) */}
                <Badge
                  variant="outline"
                  colorScheme={
                    !answered
                      ? "gray"
                      : isCorrectOption
                      ? "green"
                      : isSelected
                      ? "red"
                      : "gray"
                  }
                  borderRadius="full"
                  minW="24px"
                  textAlign="center"
                >
                  {String.fromCharCode(65 + index)} {/* A, B, C, D */}
                </Badge>
                <Text fontSize="sm">{option}</Text>
                {/* Tick/Cross icon after answering */}
                {answered && isCorrectOption && (
                  <Text ml="auto">✅</Text>
                )}
                {answered && isSelected && !isCorrectOption && (
                  <Text ml="auto">❌</Text>
                )}
              </Flex>
            </Box>
          );
        })}
      </VStack>

      {/* ─── Feedback and Explanation ────────────────────────────── */}
      {answered && (
        <Box mt={3}>
          {/* Correct/Incorrect banner */}
          <Box
            p={3}
            borderRadius="md"
            bg={isCorrect ? "green.50" : "orange.50"}
            border="1px solid"
            borderColor={isCorrect ? "green.200" : "orange.200"}
            mb={explanation ? 2 : 0}
          >
            <Text
              fontWeight="semibold"
              color={isCorrect ? "green.700" : "orange.700"}
              fontSize="sm"
            >
              {isCorrect ? "✅ Correct! Well done!" : "❌ Not quite right."}
            </Text>
          </Box>

          {/* Explanation */}
          {explanation && (
            <Box
              p={3}
              borderRadius="md"
              bg={useColorModeValue("gray.50", "gray.750")}
              border="1px solid"
              borderColor="gray.200"
            >
              <Text fontSize="xs" fontWeight="semibold" color="gray.500" mb={1}>
                💡 Explanation:
              </Text>
              <Text fontSize="sm" color="gray.600">
                {explanation}
              </Text>
            </Box>
          )}

          {/* Try Again button */}
          <Button
            size="xs"
            variant="ghost"
            colorScheme="blue"
            mt={2}
            onClick={handleReset}
          >
            🔄 Try Again
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default MCQBlock;
