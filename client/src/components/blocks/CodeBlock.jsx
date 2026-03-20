/**
 * src/components/blocks/CodeBlock.jsx
 * =====================================
 * CODE BLOCK - Syntax-Highlighted Code Renderer
 *
 * Renders code snippets with syntax highlighting using
 * react-syntax-highlighter with the "atom-one-dark" theme.
 *
 * Features:
 *  - Syntax highlighting for 50+ languages
 *  - Language label in top-right corner
 *  - Copy-to-clipboard button
 *  - Line numbers
 *
 * @param {string} language - Programming language (e.g., "python", "javascript")
 * @param {string} code - The code string to display
 */
import React, { useState } from "react";
import { Box, Flex, Text, IconButton, useToast, useColorModeValue, Badge } from "@chakra-ui/react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";

const CodeBlock = ({ language = "javascript", code = "" }) => {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const { colorMode } = React.useContext
    ? { colorMode: "dark" }
    : { colorMode: "dark" };
  const isDark = useColorModeValue(false, true);
  const bgColor = useColorModeValue("gray.900", "gray.950");
  const headerBg = useColorModeValue("#282c34", "#1a1a2e");

  /**
   * handleCopy
   * ----------
   * Copies the code to the clipboard and shows a toast notification.
   */
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Code copied!",
        status: "success",
        duration: 1500,
        isClosable: true,
        position: "top-right",
      });
    } catch {
      // Fallback for browsers without clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = code;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Box
      borderRadius="lg"
      overflow="hidden"
      border="1px solid"
      borderColor="gray.700"
      className="code-block-wrapper"
      my={2}
    >
      {/* ─── Code Block Header ─────────────────────────────────────── */}
      <Flex
        bg={headerBg}
        px={4}
        py={2}
        align="center"
        justify="space-between"
      >
        {/* Window dots (decorative - like macOS terminal) */}
        <Flex gap={1.5}>
          <Box w="12px" h="12px" borderRadius="full" bg="red.400" />
          <Box w="12px" h="12px" borderRadius="full" bg="yellow.400" />
          <Box w="12px" h="12px" borderRadius="full" bg="green.400" />
        </Flex>

        {/* Language badge */}
        <Badge
          colorScheme="blue"
          variant="subtle"
          fontSize="xs"
          textTransform="uppercase"
          letterSpacing="wider"
        >
          {language}
        </Badge>

        {/* Copy button */}
        <IconButton
          aria-label="Copy code"
          icon={<span>{copied ? "✅" : "📋"}</span>}
          size="xs"
          variant="ghost"
          onClick={handleCopy}
          color="gray.400"
          _hover={{ color: "white" }}
        />
      </Flex>

      {/* ─── Syntax Highlighted Code ───────────────────────────────── */}
      <SyntaxHighlighter
        language={language}
        style={oneDark} // Dark theme from atom-one-dark
        showLineNumbers={true}
        lineNumberStyle={{
          color: "#606060",
          fontSize: "0.8em",
          paddingRight: "1em",
          userSelect: "none",
        }}
        customStyle={{
          margin: 0,
          padding: "1rem",
          fontSize: "0.875rem",
          lineHeight: "1.6",
          background: "#282c34",
          maxHeight: "500px", // Scrollable for very long code blocks
          overflowY: "auto",
        }}
        wrapLines={true}
        wrapLongLines={false}
      >
        {code}
      </SyntaxHighlighter>
    </Box>
  );
};

export default CodeBlock;
