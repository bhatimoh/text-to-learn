/**
 * src/pages/NotFoundPage.jsx
 * ===========================
 * 404 NOT FOUND PAGE
 * Shown when the user navigates to an unrecognized URL.
 */
import React from "react";
import { Link } from "react-router-dom";
import { Box, Container, Heading, Text, Button, VStack } from "@chakra-ui/react";

const NotFoundPage = () => (
  <Container maxW="container.md" py={20}>
    <VStack spacing={6} textAlign="center">
      <Text fontSize="6xl">🔍</Text>
      <Heading size="2xl">404</Heading>
      <Heading size="lg" fontWeight="normal" color="gray.500">
        Page Not Found
      </Heading>
      <Text color="gray.500">
        The page you're looking for doesn't exist or has been moved.
      </Text>
      <Button as={Link} to="/" colorScheme="blue" size="lg">
        ← Back to Home
      </Button>
    </VStack>
  </Container>
);

export default NotFoundPage;
