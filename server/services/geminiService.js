/**
 * services/geminiService.js
 * =========================
 * GOOGLE GEMINI AI SERVICE
 *
 * This service handles all interactions with the Google Gemini API.
 * It provides two main functions:
 *
 *  1. generateCourseOutline(topic)
 *     - Takes a user's topic string
 *     - Returns a structured course outline (title, description, modules, lesson titles)
 *     - Used during the initial course creation flow
 *
 *  2. generateLessonContent(courseTitle, moduleTitle, lessonTitle)
 *     - Takes course/module/lesson context
 *     - Returns detailed lesson content blocks (headings, paragraphs, code, video query, MCQs)
 *     - Used when a user opens a lesson for the first time
 *
 *  3. translateToHinglish(text)
 *     - Takes English lesson text
 *     - Returns Hinglish translation for accessibility
 *
 *  4. generateTTS(text)
 *     - Takes Hinglish text
 *     - Returns audio buffer for playback/download
 *
 * IMPORTANT: All prompts instruct Gemini to return STRICT JSON only.
 * We parse the response and validate it before returning to the controller.
 *
 * Flow:
 *  Controller → calls service function → builds prompt → calls Gemini API
 *  → parses JSON response → validates → returns structured data
 */

const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize the Gemini client with the API key from environment variables
// The API key must be set in .env as GEMINI_API_KEY
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Use gemini-2.0-flash — current stable model with free tier support
const MODEL_NAME = "gemini-2.0-flash";

/**
 * cleanJsonResponse
 * -----------------
 * Gemini sometimes wraps JSON in markdown code blocks like:
 *   ```json\n{ ... }\n```
 * This helper strips those wrappers to get raw JSON text.
 *
 * @param {string} text - Raw response text from Gemini
 * @returns {string} - Clean JSON string ready for JSON.parse()
 */
const cleanJsonResponse = (text) => {
  // Remove markdown code block wrappers if present
  // Pattern: ```json\n...\n``` or ```\n...\n```
  return text
    .replace(/^```json\s*/i, "") // Remove opening ```json
    .replace(/^```\s*/i, "")     // Remove opening ```
    .replace(/```\s*$/i, "")     // Remove closing ```
    .trim();                      // Remove leading/trailing whitespace
};

/**
 * generateCourseOutline
 * ---------------------
 * Generates a complete course outline from a user-provided topic.
 *
 * Prompt Strategy:
 *  - Instructs Gemini to act as an expert curriculum designer
 *  - Requests 3-6 modules, each with 3-5 lesson titles
 *  - Forces strict JSON output with no extra commentary
 *
 * Expected JSON Shape:
 * {
 *   "title": "Course Title",
 *   "description": "Course description...",
 *   "tags": ["tag1", "tag2"],
 *   "modules": [
 *     {
 *       "title": "Module Title",
 *       "lessons": ["Lesson Title 1", "Lesson Title 2", ...]
 *     },
 *     ...
 *   ]
 * }
 *
 * @param {string} topic - The user's input topic (e.g., "Intro to React Hooks")
 * @returns {Promise<Object>} - Parsed course outline object
 * @throws {Error} - If AI call fails or JSON parsing fails
 */
const generateCourseOutline = async (topic) => {
  // Get the generative model instance
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  // Build the structured prompt for course outline generation
  // Key principles:
  //   1. Role-playing: "Act as an expert curriculum designer"
  //   2. Strict format: Must return ONLY valid JSON
  //   3. Progression: Foundation → Core → Advanced concepts
  //   4. Coverage: Ensure comprehensive topic coverage
  const prompt = `
You are an expert curriculum designer and educator.
Generate a complete online course outline for the topic: "${topic}"

Requirements:
- Create 3 to 6 modules that logically progress from foundational to advanced concepts
- Each module must have 3 to 5 specific lesson titles
- Ensure comprehensive coverage of all essential subtopics
- Make the course practical and actionable for learners

Return ONLY a valid JSON object with NO markdown formatting, NO code blocks, NO explanations.
The JSON must follow this EXACT structure:
{
  "title": "Full Course Title",
  "description": "A 2-3 sentence description of what students will learn in this course",
  "tags": ["tag1", "tag2", "tag3"],
  "modules": [
    {
      "title": "Module 1 Title",
      "lessons": ["Lesson 1 Title", "Lesson 2 Title", "Lesson 3 Title"]
    },
    {
      "title": "Module 2 Title",
      "lessons": ["Lesson 1 Title", "Lesson 2 Title", "Lesson 3 Title", "Lesson 4 Title"]
    }
  ]
}

Topic: ${topic}
`;

  try {
    // Call the Gemini API to generate content
    const result = await model.generateContent(prompt);

    // Extract the text response from the result
    const responseText = result.response.text();

    // Clean the response (remove markdown wrappers if any)
    const cleanedText = cleanJsonResponse(responseText);

    // Parse the JSON string into a JavaScript object
    const courseOutline = JSON.parse(cleanedText);

    // Basic validation: ensure required fields exist
    if (!courseOutline.title || !courseOutline.modules || !Array.isArray(courseOutline.modules)) {
      throw new Error("Invalid course outline structure returned by AI");
    }

    return courseOutline;
  } catch (error) {
    // Re-throw with more context for the controller to handle
    throw new Error(`Gemini course generation failed: ${error.message}`);
  }
};

/**
 * generateLessonContent
 * ---------------------
 * Generates detailed, rich lesson content for a specific lesson.
 *
 * Prompt Strategy:
 *  - Provides full course/module/lesson context for relevant content
 *  - Requests multiple content block types (heading, paragraph, code, video, MCQ)
 *  - Requests 4-5 MCQ questions with explanations
 *  - Forces strict JSON output
 *
 * Expected JSON Shape:
 * {
 *   "title": "Lesson Title",
 *   "objectives": ["Objective 1", "Objective 2"],
 *   "content": [
 *     { "type": "heading", "text": "Section Title" },
 *     { "type": "paragraph", "text": "..." },
 *     { "type": "code", "language": "python", "text": "print('hello')" },
 *     { "type": "video", "query": "search query for youtube" },
 *     { "type": "mcq", "question": "?", "options": [...], "answer": 0, "explanation": "..." }
 *   ]
 * }
 *
 * @param {string} courseTitle  - Parent course title (for context)
 * @param {string} moduleTitle  - Parent module title (for context)
 * @param {string} lessonTitle  - The specific lesson to generate content for
 * @returns {Promise<Object>}   - Parsed lesson content object
 * @throws {Error}              - If AI call fails or JSON parsing fails
 */
const generateLessonContent = async (courseTitle, moduleTitle, lessonTitle) => {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  // Build the lesson content generation prompt
  // Context is provided so AI generates relevant, cohesive content
  const prompt = `
You are an expert educator creating detailed lesson content for an online course.

Course: "${courseTitle}"
Module: "${moduleTitle}"
Lesson: "${lessonTitle}"

Create comprehensive lesson content that includes:
1. Clear learning objectives (2-3 bullet points)
2. Multiple content sections with headings and explanatory paragraphs
3. A relevant code example if appropriate for the topic (use "code" block)
4. One YouTube video search query for this lesson topic (use "video" block)
5. 4 to 5 multiple choice questions (MCQs) at the end, each with 4 options, the correct answer index (0-based), and a brief explanation

Return ONLY a valid JSON object with NO markdown formatting, NO code blocks, NO extra text.
Follow this EXACT structure:
{
  "title": "${lessonTitle}",
  "objectives": [
    "Students will be able to understand...",
    "Students will be able to apply..."
  ],
  "content": [
    { "type": "heading", "text": "Section Heading" },
    { "type": "paragraph", "text": "Detailed explanation paragraph here..." },
    { "type": "code", "language": "javascript", "text": "// Code example here\nconsole.log('example');" },
    { "type": "video", "query": "specific youtube search query for this lesson" },
    { "type": "heading", "text": "Quiz" },
    {
      "type": "mcq",
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0,
      "explanation": "Option A is correct because..."
    }
  ]
}

Note: 
- Only include ONE "video" block per lesson
- Include code blocks ONLY if the topic is technical and benefits from code examples
- MCQ answer field is the 0-based index of the correct option in the options array
- Include 4-5 MCQ blocks at the end of the content array
`;

  try {
    // Call Gemini API
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Clean and parse the JSON response
    const cleanedText = cleanJsonResponse(responseText);
    const lessonContent = JSON.parse(cleanedText);

    // Validate the structure
    if (!lessonContent.title || !lessonContent.content || !Array.isArray(lessonContent.content)) {
      throw new Error("Invalid lesson content structure returned by AI");
    }

    return lessonContent;
  } catch (error) {
    throw new Error(`Gemini lesson generation failed: ${error.message}`);
  }
};

/**
 * translateToHinglish
 * -------------------
 * Translates English lesson text to Hinglish (Hindi written in Roman script).
 * This makes content accessible to learners who are more comfortable with Hindi
 * but familiar with Roman script.
 *
 * Example:
 *   Input:  "Machine learning is a subset of artificial intelligence"
 *   Output: "Machine learning artificial intelligence ka ek subset hai"
 *
 * @param {string} englishText - English text to translate
 * @returns {Promise<string>}  - Hinglish translation
 * @throws {Error}             - If translation fails
 */
const translateToHinglish = async (englishText) => {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  const prompt = `
Translate the following English educational text to Hinglish.
Hinglish means: write in Roman script (English alphabet) but use Hindi words mixed with English technical terms.
Keep technical terms in English. Make it conversational and easy to understand.
Return ONLY the translated Hinglish text, nothing else.

English text:
"${englishText}"
`;

  try {
    const result = await model.generateContent(prompt);
    // Return the raw text (no JSON parsing needed here)
    return result.response.text().trim();
  } catch (error) {
    throw new Error(`Hinglish translation failed: ${error.message}`);
  }
};

// Export all service functions for use in controllers
module.exports = {
  generateCourseOutline,
  generateLessonContent,
  translateToHinglish,
};
