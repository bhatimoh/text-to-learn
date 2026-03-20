# 🚀 Postman API Testing Guide — Text-to-Learn

Complete guide for testing all 9 API endpoints using Postman.

---

## 📦 Step 1: Setup Postman Environment

Create a Postman Environment called **"Text-to-Learn Local"** with these variables:

| Variable | Initial Value | Description |
|----------|--------------|-------------|
| `BASE_URL` | `http://localhost:5000` | Backend server URL |
| `TOKEN` | *(leave blank)* | Auth0 Bearer token (filled in Step 2) |
| `COURSE_ID` | *(leave blank)* | Filled after creating a course |
| `LESSON_ID` | *(leave blank)* | Filled after fetching a course |

> **How to create an Environment in Postman:**
> Click the gear icon ⚙️ (top right) → "Manage Environments" → "Add" → enter the variables above → Save

---

## 🔐 Step 2: Get Your Auth0 Bearer Token

Protected routes (`POST /api/courses`, `GET /api/courses/my`, `DELETE /api/courses/:id`) require a Bearer token.

### Method A: Get Token from the Frontend App
1. Open your app at `http://localhost:5173`
2. Log in with Auth0
3. Open **Browser DevTools** → **Application** tab → **Local Storage**
4. Find the key containing `@@auth0spajs@@` → expand it → find `body.access_token`
5. Copy that token value

### Method B: Auth0 Management API (for testing without frontend)
1. Go to Auth0 Dashboard → **Applications → APIs**
2. Click your API → go to **"Test"** tab
3. Copy the `access_token` from the response shown there

### Set the Token in Postman Environment:
- Click your environment → set `TOKEN` = the access token you copied
- All protected requests in this guide use `{{TOKEN}}` automatically

---

## 📋 API Endpoints — Complete Testing Guide

---

## 1️⃣ Health Check

**Purpose:** Verify the server is running.

| Field | Value |
|-------|-------|
| **Method** | `GET` |
| **URL** | `{{BASE_URL}}/health` |
| **Auth** | None |
| **Body** | None |

### Headers:
```
(none required)
```

### Expected Response `200 OK`:
```json
{
  "status": "OK",
  "message": "Text-to-Learn API is running",
  "timestamp": "2026-03-20T14:00:00.000Z",
  "environment": "development"
}
```

---

## 2️⃣ Generate a New Course ⭐ (Start Here)

**Purpose:** Submit a topic prompt → AI generates full course structure.
> ⚠️ **Requires Auth** — set `TOKEN` first (see Step 2)

| Field | Value |
|-------|-------|
| **Method** | `POST` |
| **URL** | `{{BASE_URL}}/api/courses` |
| **Auth** | Bearer Token |
| **Body** | JSON |

### Auth Tab in Postman:
```
Type: Bearer Token
Token: {{TOKEN}}
```

### Headers:
```
Content-Type: application/json
Authorization: Bearer {{TOKEN}}
```

### Request Body (raw JSON):
```json
{
  "prompt": "Introduction to Machine Learning"
}
```

### More Example Prompts to Test:
```json
{ "prompt": "React Hooks for Beginners" }
{ "prompt": "Basics of Python Programming" }
{ "prompt": "How Blockchain Works" }
{ "prompt": "Introduction to SQL Databases" }
```

### Expected Response `201 Created`:
```json
{
  "message": "Course generated successfully",
  "course": {
    "_id": "64abc123def456ghi789",
    "title": "Introduction to Machine Learning",
    "description": "A comprehensive course covering the fundamentals of ML...",
    "creator": "auth0|abc123",
    "tags": ["machine-learning", "AI", "data-science"],
    "modules": [
      {
        "_id": "64mod111",
        "title": "What is Machine Learning?",
        "lessons": [
          { "_id": "64les111", "title": "Definition and Overview", "isEnriched": false },
          { "_id": "64les112", "title": "Types of ML", "isEnriched": false }
        ]
      },
      {
        "_id": "64mod222",
        "title": "Supervised Learning",
        "lessons": [
          { "_id": "64les221", "title": "Classification", "isEnriched": false }
        ]
      }
    ],
    "createdAt": "2026-03-20T14:00:00.000Z"
  }
}
```

### 📝 After Running:
Copy the `course._id` value and set it as the `COURSE_ID` environment variable.
Copy the first `lessons[0]._id` and set it as the `LESSON_ID` environment variable.

---

## 3️⃣ Get My Courses

**Purpose:** Fetch all courses created by the logged-in user.
> ⚠️ **Requires Auth**

| Field | Value |
|-------|-------|
| **Method** | `GET` |
| **URL** | `{{BASE_URL}}/api/courses/my` |
| **Auth** | Bearer Token |
| **Body** | None |

### Headers:
```
Authorization: Bearer {{TOKEN}}
```

### Expected Response `200 OK`:
```json
{
  "courses": [
    {
      "_id": "64abc123def456ghi789",
      "title": "Introduction to Machine Learning",
      "description": "A comprehensive course...",
      "tags": ["machine-learning", "AI"],
      "modules": [...],
      "createdAt": "2026-03-20T14:00:00.000Z"
    }
  ],
  "count": 1
}
```

---

## 4️⃣ Get Course by ID

**Purpose:** Fetch a specific course with all its modules and lesson titles.
> ✅ **Public** — No auth required

| Field | Value |
|-------|-------|
| **Method** | `GET` |
| **URL** | `{{BASE_URL}}/api/courses/{{COURSE_ID}}` |
| **Auth** | None |
| **Body** | None |

### Expected Response `200 OK`:
```json
{
  "course": {
    "_id": "64abc123def456ghi789",
    "title": "Introduction to Machine Learning",
    "description": "A comprehensive course...",
    "tags": ["machine-learning"],
    "modules": [
      {
        "_id": "64mod111",
        "title": "What is Machine Learning?",
        "lessons": [
          {
            "_id": "64les111",
            "title": "Definition and Overview",
            "isEnriched": false
          }
        ]
      }
    ],
    "createdAt": "2026-03-20T14:00:00.000Z"
  }
}
```

### Error Response `404 Not Found`:
```json
{
  "message": "Course not found"
}
```

---

## 5️⃣ Get Lesson by ID

**Purpose:** Fetch a specific lesson. If not yet enriched (no AI content), returns just the title.
> ✅ **Public** — No auth required

| Field | Value |
|-------|-------|
| **Method** | `GET` |
| **URL** | `{{BASE_URL}}/api/lessons/{{LESSON_ID}}` |
| **Auth** | None |
| **Body** | None |

### Expected Response `200 OK` (not yet enriched):
```json
{
  "lesson": {
    "_id": "64les111",
    "title": "Definition and Overview",
    "content": [],
    "objectives": [],
    "isEnriched": false,
    "module": "64mod111"
  }
}
```

### Expected Response `200 OK` (already enriched):
```json
{
  "lesson": {
    "_id": "64les111",
    "title": "Definition and Overview",
    "content": [
      { "type": "heading", "text": "What is Machine Learning?" },
      { "type": "paragraph", "text": "Machine learning is a subset of AI..." },
      { "type": "code", "language": "python", "text": "import sklearn\nprint('Hello ML!')" },
      { "type": "video", "query": "machine learning introduction tutorial" },
      { "type": "mcq", "question": "What is ML?", "options": ["A", "B", "C", "D"], "answer": 1, "explanation": "..." }
    ],
    "objectives": ["Understand what ML is", "Identify types of ML"],
    "isEnriched": true
  }
}
```

---

## 6️⃣ Enrich Lesson (Generate AI Content) ⭐

**Purpose:** Triggers Gemini AI to generate full lesson content (headings, paragraphs, code, video query, MCQs).
> ✅ **Public** — No auth required
> ⏱️ **This may take 10-30 seconds** (calls Gemini AI API)

| Field | Value |
|-------|-------|
| **Method** | `POST` |
| **URL** | `{{BASE_URL}}/api/lessons/{{LESSON_ID}}/enrich` |
| **Auth** | None |
| **Body** | None |

### Headers:
```
(none required)
```

### Expected Response `200 OK`:
```json
{
  "message": "Lesson enriched successfully",
  "lesson": {
    "_id": "64les111",
    "title": "Definition and Overview",
    "objectives": [
      "Understand the definition of machine learning",
      "Identify real-world applications of ML",
      "Differentiate between AI, ML, and Deep Learning"
    ],
    "content": [
      {
        "type": "heading",
        "text": "What is Machine Learning?"
      },
      {
        "type": "paragraph",
        "text": "Machine learning is a subset of artificial intelligence (AI) that enables systems to learn and improve from experience without being explicitly programmed..."
      },
      {
        "type": "code",
        "language": "python",
        "text": "# Simple ML example with scikit-learn\nfrom sklearn.linear_model import LinearRegression\nimport numpy as np\n\nX = np.array([[1], [2], [3], [4], [5]])\ny = np.array([2, 4, 6, 8, 10])\n\nmodel = LinearRegression()\nmodel.fit(X, y)\nprint(model.predict([[6]]))"
      },
      {
        "type": "video",
        "query": "machine learning introduction tutorial for beginners"
      },
      {
        "type": "mcq",
        "question": "Which of the following best describes Machine Learning?",
        "options": [
          "A programming language used for data analysis",
          "A subset of AI that enables systems to learn from data",
          "A database management system",
          "A type of computer hardware"
        ],
        "answer": 1,
        "explanation": "Machine Learning is indeed a subset of AI that focuses on developing systems that can learn and adapt from experience without being explicitly programmed for each task."
      }
    ],
    "isEnriched": true
  }
}
```

### If Already Enriched (returns cached content):
```json
{
  "message": "Lesson already enriched",
  "lesson": { ... }
}
```

---

## 7️⃣ YouTube Video Search

**Purpose:** Search YouTube for a relevant educational video based on a query string.
> ✅ **Public** — No auth required

| Field | Value |
|-------|-------|
| **Method** | `GET` |
| **URL** | `{{BASE_URL}}/api/youtube?query=machine learning tutorial` |
| **Auth** | None |
| **Body** | None |

### Query Parameter:
```
query = machine learning tutorial
```
*(encode spaces as `%20` or just type naturally in Postman's Params tab)*

### Using Postman Params Tab:
| Key | Value |
|-----|-------|
| `query` | `machine learning tutorial` |

### Expected Response `200 OK`:
```json
{
  "video": {
    "videoId": "ukzFI9rgwfU",
    "title": "Machine Learning for Everybody – Full Course",
    "thumbnailUrl": "https://i.ytimg.com/vi/ukzFI9rgwfU/mqdefault.jpg",
    "channelTitle": "freeCodeCamp.org",
    "publishedAt": "2022-09-01T14:00:00Z"
  }
}
```

### Error Response (no API key / quota exceeded):
```json
{
  "message": "YouTube API error",
  "error": "quotaExceeded"
}
```

### More Test Queries:
```
GET {{BASE_URL}}/api/youtube?query=react hooks tutorial
GET {{BASE_URL}}/api/youtube?query=python for beginners
GET {{BASE_URL}}/api/youtube?query=blockchain explained
```

---

## 8️⃣ Generate Hinglish TTS Audio

**Purpose:** Translates lesson content to Hinglish and generates audio (WAV file).
> ✅ **Public** — No auth required
> ⏱️ **May take 5-15 seconds** (calls Gemini translation + TTS API)

| Field | Value |
|-------|-------|
| **Method** | `POST` |
| **URL** | `{{BASE_URL}}/api/tts/{{LESSON_ID}}` |
| **Auth** | None |
| **Body** | None (or optional JSON) |

### Optional Request Body:
```json
{
  "voiceName": "Kore"
}
```
*(If omitted, uses default voice)*

### Expected Response `200 OK`:
- **Content-Type:** `audio/wav`
- **Body:** Binary WAV audio data (plays automatically in Postman's audio preview)
- The response will play as audio in Postman

### Response Headers:
```
Content-Type: audio/wav
Content-Disposition: attachment; filename="lesson-hinglish.wav"
```

### To Save the Audio File in Postman:
1. Send the request
2. Click "Save Response" → "Save to a file"
3. Save as `lesson.wav`
4. Open with any media player

### Error (Lesson not enriched yet):
```json
{
  "message": "Lesson must be enriched before TTS generation. Call POST /api/lessons/:id/enrich first."
}
```

---

## 9️⃣ Delete Course

**Purpose:** Permanently deletes a course and all its modules/lessons.
> ⚠️ **Requires Auth** — only the course creator can delete

| Field | Value |
|-------|-------|
| **Method** | `DELETE` |
| **URL** | `{{BASE_URL}}/api/courses/{{COURSE_ID}}` |
| **Auth** | Bearer Token |
| **Body** | None |

### Headers:
```
Authorization: Bearer {{TOKEN}}
```

### Expected Response `200 OK`:
```json
{
  "message": "Course deleted successfully",
  "deletedCourse": {
    "_id": "64abc123def456ghi789",
    "title": "Introduction to Machine Learning"
  }
}
```

### Error Response `403 Forbidden` (not the owner):
```json
{
  "message": "Unauthorized: You can only delete your own courses"
}
```

### Error Response `404 Not Found`:
```json
{
  "message": "Course not found"
}
```

---

## 🧪 Recommended Testing Order

Test the endpoints in this sequence to ensure data flows correctly:

```
1. GET  /health                          → Verify server is up
2. POST /api/courses                     → Create course (save _id as COURSE_ID)
3. GET  /api/courses/my                  → View your courses
4. GET  /api/courses/{{COURSE_ID}}       → Get full course + module/lesson IDs
                                            (save a lesson._id as LESSON_ID)
5. GET  /api/lessons/{{LESSON_ID}}       → View unenriched lesson
6. POST /api/lessons/{{LESSON_ID}}/enrich → Generate AI content (takes ~15-30s)
7. GET  /api/lessons/{{LESSON_ID}}       → View enriched lesson with full content
8. GET  /api/youtube?query=...           → Test YouTube video search
9. POST /api/tts/{{LESSON_ID}}           → Generate Hinglish audio
10. DELETE /api/courses/{{COURSE_ID}}    → Delete course (test last!)
```

---

## ❗ Common Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `401 Unauthorized` | Missing or expired token | Re-login in frontend, copy new token |
| `404 /health%20` | Trailing space in URL | Remove the space: `/health` not `/health ` |
| `500 AI generation failed` | Invalid Gemini API key | Check `GEMINI_API_KEY` in `server/.env` |
| `500 YouTube search failed` | Invalid/missing YouTube key | Check `YOUTUBE_API_KEY` in `server/.env` |
| `503 Database connection failed` | Wrong MongoDB URI | Check `MONGO_URI` in `server/.env` |
| `400 Topic is required` | Missing body in POST /courses | Add `{"topic": "your topic"}` to body |
| `429 Too Many Requests` | Gemini rate limit | Wait 1 minute and retry |

---

## 📥 Import as Postman Collection

Save the following as `text-to-learn.postman_collection.json` and import it into Postman:

```json
{
  "info": {
    "name": "Text-to-Learn API",
    "description": "All endpoints for the Text-to-Learn AI Course Generator",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    { "key": "BASE_URL", "value": "http://localhost:5000" },
    { "key": "TOKEN", "value": "" },
    { "key": "COURSE_ID", "value": "" },
    { "key": "LESSON_ID", "value": "" }
  ],
  "item": [
    {
      "name": "1. Health Check",
      "request": {
        "method": "GET",
        "url": "{{BASE_URL}}/health"
      }
    },
    {
      "name": "2. Generate Course",
      "request": {
        "method": "POST",
        "url": "{{BASE_URL}}/api/courses",
        "header": [
          { "key": "Content-Type", "value": "application/json" },
          { "key": "Authorization", "value": "Bearer {{TOKEN}}" }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\"topic\": \"Introduction to Machine Learning\"}"
        }
      }
    },
    {
      "name": "3. Get My Courses",
      "request": {
        "method": "GET",
        "url": "{{BASE_URL}}/api/courses/my",
        "header": [{ "key": "Authorization", "value": "Bearer {{TOKEN}}" }]
      }
    },
    {
      "name": "4. Get Course by ID",
      "request": {
        "method": "GET",
        "url": "{{BASE_URL}}/api/courses/{{COURSE_ID}}"
      }
    },
    {
      "name": "5. Get Lesson by ID",
      "request": {
        "method": "GET",
        "url": "{{BASE_URL}}/api/lessons/{{LESSON_ID}}"
      }
    },
    {
      "name": "6. Enrich Lesson (AI)",
      "request": {
        "method": "POST",
        "url": "{{BASE_URL}}/api/lessons/{{LESSON_ID}}/enrich"
      }
    },
    {
      "name": "7. YouTube Search",
      "request": {
        "method": "GET",
        "url": {
          "raw": "{{BASE_URL}}/api/youtube?query=machine learning tutorial",
          "query": [{ "key": "query", "value": "machine learning tutorial" }]
        }
      }
    },
    {
      "name": "8. Generate Hinglish TTS",
      "request": {
        "method": "POST",
        "url": "{{BASE_URL}}/api/tts/{{LESSON_ID}}"
      }
    },
    {
      "name": "9. Delete Course",
      "request": {
        "method": "DELETE",
        "url": "{{BASE_URL}}/api/courses/{{COURSE_ID}}",
        "header": [{ "key": "Authorization", "value": "Bearer {{TOKEN}}" }]
      }
    }
  ]
}
```

> **To Import:** Open Postman → Click **"Import"** (top left) → paste the JSON above or save as `.json` file and drag-drop it.

---

*Text-to-Learn API Guide · Generated for Postman v10+*
