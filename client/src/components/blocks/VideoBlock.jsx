/**
 * src/components/blocks/VideoBlock.jsx
 * ======================================
 * VIDEO BLOCK - YouTube Video Embed
 *
 * Fetches a YouTube video matching the given search query and
 * embeds it as a responsive iframe.
 *
 * Flow:
 *  1. Receive query prop (e.g., "machine learning tutorial for beginners")
 *  2. Call GET /api/youtube?query=<query> → backend searches YouTube API
 *  3. Backend returns { videoId, title, thumbnailUrl, channelTitle }
 *  4. Render YouTube iframe embed or fallback search link
 *
 * Lazy Loading:
 *  The video is NOT fetched until the component mounts (on-demand).
 *  This saves YouTube API quota for lessons that are never viewed.
 *
 * @param {string} query - YouTube search query string
 */
import React, { useState, useEffect } from "react";
import {
  Box,
  Spinner,
  Text,
  Flex,
  Link,
  Badge,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { youtubeAPI } from "../../utils/api";

const VideoBlock = ({ query }) => {
  const [video, setVideo] = useState(null);     // YouTube video data
  const [loading, setLoading] = useState(true); // API loading state
  const [error, setError] = useState(null);     // Error message

  const borderColor = useColorModeValue("gray.200", "gray.700");
  const bgColor = useColorModeValue("gray.50", "gray.800");

  // Fetch YouTube video when component mounts or query changes
  useEffect(() => {
    const fetchVideo = async () => {
      if (!query) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        // Call backend YouTube proxy endpoint
        const response = await youtubeAPI.search(query);
        setVideo(response.data.video);
      } catch (err) {
        // Non-critical: video is supplementary content
        setError("Could not load video");
        console.warn("VideoBlock: YouTube API error", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [query]);

  // Loading state: show spinner
  if (loading) {
    return (
      <Box
        p={4}
        borderRadius="lg"
        border="1px dashed"
        borderColor={borderColor}
        textAlign="center"
      >
        <Flex align="center" justify="center" gap={2} color="gray.500">
          <Spinner size="sm" />
          <Text fontSize="sm">Loading video: "{query}"...</Text>
        </Flex>
      </Box>
    );
  }

  // Error or no video found: show a YouTube search link as fallback
  if (error || !video) {
    const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query || "")}`;
    return (
      <Box
        p={4}
        borderRadius="lg"
        border="1px dashed"
        borderColor={borderColor}
        bg={bgColor}
      >
        <Flex align="center" gap={2}>
          <Text fontSize="xl">📺</Text>
          <VStack align="flex-start" spacing={0}>
            <Text fontSize="sm" fontWeight="semibold">
              Video: {query}
            </Text>
            <Link
              href={youtubeSearchUrl}
              isExternal
              color="blue.400"
              fontSize="sm"
            >
              Search on YouTube →
            </Link>
          </VStack>
        </Flex>
      </Box>
    );
  }

  // Success: render the YouTube iframe embed
  return (
    <Box my={2}>
      {/* Video metadata header */}
      <Flex align="center" gap={2} mb={2}>
        <Badge colorScheme="red" variant="subtle">
          📺 Video
        </Badge>
        <Text fontSize="sm" color="gray.500" noOfLines={1}>
          {video.title}
        </Text>
      </Flex>

      {/*
       * Responsive iframe container using aspect ratio trick:
       * paddingBottom: "56.25%" = 16:9 aspect ratio (9/16 = 0.5625)
       * The iframe is positioned absolutely to fill this container
       */}
      <Box
        position="relative"
        paddingBottom="56.25%"
        height={0}
        overflow="hidden"
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
        shadow="md"
      >
        <Box
          as="iframe"
          position="absolute"
          top={0}
          left={0}
          width="100%"
          height="100%"
          // YouTube embed URL format
          src={`https://www.youtube.com/embed/${video.videoId}?rel=0&modestbranding=1`}
          title={video.title}
          // Allow: autoplay, clipboard-write, encrypted-media, picture-in-picture
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          border={0}
          loading="lazy" // Lazy load the iframe for performance
        />
      </Box>

      {/* Channel info */}
      {video.channelTitle && (
        <Text fontSize="xs" color="gray.500" mt={1}>
          📺 {video.channelTitle}
        </Text>
      )}
    </Box>
  );
};

export default VideoBlock;
