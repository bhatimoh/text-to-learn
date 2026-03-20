/**
 * src/components/blocks/HeadingBlock.jsx
 * ========================================
 * HEADING BLOCK - Section Title Renderer
 *
 * Renders a styled section heading inside a lesson.
 * Used for major section separators like "What is Machine Learning?"
 *
 * @param {string} text - The heading text to display
 */
import React from "react";
import { Heading, Divider, Box } from "@chakra-ui/react";

const HeadingBlock = ({ text }) => {
  if (!text) return null;
  return (
    <Box mt={4} mb={2}>
      {/* Section divider before heading for visual separation */}
      <Heading
        as="h2"
        size="md"
        bgGradient="linear(to-r, blue.400, cyan.400)"
        bgClip="text"
        mb={2}
      >
        {text}
      </Heading>
      <Divider borderColor="blue.200" opacity={0.4} />
    </Box>
  );
};

export default HeadingBlock;
