/**
 * src/components/blocks/ParagraphBlock.jsx
 * ==========================================
 * PARAGRAPH BLOCK - Body Text Renderer
 *
 * Renders body text content from the lesson.
 * Supports bold (**text**) and inline code (`code`) formatting.
 *
 * @param {string} text - The paragraph text (may contain **bold** or `code`)
 */
import React from "react";
import { Text, useColorModeValue } from "@chakra-ui/react";

/**
 * parseInlineFormatting
 * ----------------------
 * Parses simple inline markdown formatting:
 *  **text** → <strong>text</strong>
 *  `code`   → <code>code</code>
 *
 * @param {string} text - Raw text with optional inline markdown
 * @returns {Array} - Array of React elements and strings
 */
const parseInlineFormatting = (text) => {
  if (!text) return null;

  // Split by bold (**...**) and inline code (`...`)
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      // Bold text: remove the ** markers
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    } else if (part.startsWith("`") && part.endsWith("`")) {
      // Inline code: styled with monospace font
      return (
        <code
          key={i}
          style={{
            fontFamily: "JetBrains Mono, Fira Code, monospace",
            fontSize: "0.875em",
            padding: "1px 4px",
            borderRadius: "3px",
            backgroundColor: "rgba(99, 179, 237, 0.1)",
            border: "1px solid rgba(99, 179, 237, 0.2)",
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part; // Plain text
  });
};

const ParagraphBlock = ({ text }) => {
  const textColor = useColorModeValue("gray.700", "gray.300");

  if (!text) return null;

  return (
    <Text
      color={textColor}
      lineHeight="1.8"
      fontSize="md"
    >
      {parseInlineFormatting(text)}
    </Text>
  );
};

export default ParagraphBlock;
