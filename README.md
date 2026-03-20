# 📚 Text-to-Learn: AI-Powered Course Generator

Transform any topic into a complete, structured online course powered by Google Gemini AI.

---

## 🚀 Live Demo

- **Frontend:** [https://your-app.vercel.app](https://your-app.vercel.app)
- **Backend API:** [https://your-backend.onrender.com](https://your-backend.onrender.com)
- **Health Check:** [https://your-backend.onrender.com/health](https://your-backend.onrender.com/health)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 AI Course Generation | Enter any topic → get a full course with 3-6 modules and 3-5 lessons each |
| 📺 YouTube Videos | Each lesson automatically embeds a relevant YouTube video |
| 🧠 Interactive Quizzes | 4-5 MCQs per lesson with explanations and feedback |
| 📄 PDF Export | Download any lesson as a beautifully formatted PDF |
| 🗣️ Hinglish Audio | AI-translated Hinglish explanation via text-to-speech |
| 🔐 Auth0 Login | Secure OAuth2 authentication with Google/GitHub/email |
| 💾 Persistent Courses | All courses saved to MongoDB and accessible anytime |
| 🌙 Dark/Light Mode | Full dark mode support |

---

## 🏗️ Architecture

```
Text-to-Learn
├── client/           # React + Vite + Chakra UI (deployed to Vercel)
│   └── src/
│       ├── components/
│       │   ├── blocks/       # HeadingBlock, ParagraphBlock, CodeBlock, VideoBlock, MCQBlock
│       │   ├── Navbar.jsx
│       │   ├── Sidebar.jsx
│       │   ├── PromptForm.jsx
│       │   ├── LessonRenderer.jsx
│       │   └── LessonPDFExporter.jsx
│       ├── pages/            # HomePage, CoursePage, LessonPage, NotFoundPage
│       ├── hooks/            # useAuth
│       └── utils/            # api.js (Axios client)
│
└── server/           # Node.js + Express + MongoDB (deployed to Render)
    ├── config/       # db.js (MongoDB connection)
    ├── models/       # Course, Module, Lesson (Mongoose schemas)
    ├── services/     # geminiService.js, youtubeService.js
    ├── controllers/  # courseController, lessonController, youtubeController, ttsController
    ├── routes/       # All API routes
    ├── middlewares/  # authMiddleware, errorMiddleware
    └── server.js     # Express entry point
```

---

## 🔄 Application Flow

```
User enters topic
    ↓
PromptForm → POST /api/courses
    ↓
courseController → geminiService.generateCourse()
    ↓
Gemini AI generates: title, description, tags, modules[], lessons[]
    ↓
MongoDB saves: Course → Modules → Lessons (stubs, not enriched yet)
    ↓
User navigates to a lesson (LessonPage)
    ↓
lessonController.enrichLesson() → geminiService.generateLesson()
    ↓
Gemini AI generates: heading, paragraph, code, video, MCQ blocks
    ↓
MongoDB updates lesson with content (isEnriched = true)
    ↓
LessonRenderer displays content blocks
    ↓
VideoBlock → GET /api/youtube?query=... → YouTube API → iframe embed
    ↓
TTS button → POST /api/tts/:lessonId → Gemini translates to Hinglish
    ↓
PDF button → html2canvas + jsPDF → downloads lesson as PDF
```

---

## 🛠️ Tech Stack

### Frontend
- **React 18** + **Vite** (fast dev server + HMR)
- **Chakra UI** (accessible component library with dark mode)
- **React Router v6** (client-side routing)
- **Auth0 React SDK** (OAuth2 authentication)
- **Axios** (HTTP client)
- **react-syntax-highlighter** (code block syntax highlighting)
- **html2canvas + jsPDF** (PDF export)

### Backend
- **Node.js** + **Express** (REST API server)
- **MongoDB** + **Mongoose** (database + ODM)
- **@google/generative-ai** (Gemini AI SDK)
- **Axios** (YouTube API calls)
- **express-jwt + jwks-rsa** (Auth0 JWT validation)

### AI/External APIs
- **Google Gemini API** (course generation, lesson enrichment, Hinglish translation)
- **YouTube Data API v3** (video search for lessons)

### Deployment
- **Vercel** (frontend hosting with CI/CD)
- **Render** (backend hosting)
- **MongoDB Atlas** (cloud database)
- **Auth0** (identity provider)

---

## 📋 Setup Guide

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier)
- Google AI Studio API key (Gemini)
- YouTube Data API v3 key
- Auth0 account

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/text-to-learn.git
cd text-to-learn
```

### 2. Backend Setup
```bash
cd server
npm install

# Copy the example env file and fill in your values
cp .env.example .env
# Edit .env with your actual credentials

npm run dev   # Starts with nodemon on port 5000
```

### 3. Frontend Setup
```bash
cd client
npm install

# Create .env file
cat > .env << EOF
VITE_AUTH0_DOMAIN=your-tenant.auth0.com
VITE_AUTH0_CLIENT_ID=your-client-id
VITE_AUTH0_AUDIENCE=https://your-api-identifier
VITE_API_URL=http://localhost:5000
EOF

npm run dev   # Starts Vite dev server on port 5173
```

### 4. Auth0 Configuration
1. Create an Application (Single Page Application)
2. Set **Allowed Callback URLs**: `http://localhost:5173`
3. Set **Allowed Logout URLs**: `http://localhost:5173`
4. Set **Allowed Web Origins**: `http://localhost:5173`
5. Create an API with identifier matching `VITE_AUTH0_AUDIENCE`

### 5. Open in Browser
Navigate to `http://localhost:5173`

---

## 🌐 Deployment

### Backend → Render
```
Build Command: npm install
Start Command: node server.js
Root Directory: server/
Environment Variables: (all from .env)
```

### Frontend → Vercel
```
Framework Preset: Vite
Root Directory: client/
Environment Variables: VITE_AUTH0_DOMAIN, VITE_AUTH0_CLIENT_ID, VITE_AUTH0_AUDIENCE, VITE_API_URL
```

---

## 📡 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/courses` | ✅ Required | Generate new AI course |
| `GET` | `/api/courses/my` | ✅ Required | Get user's courses |
| `GET` | `/api/courses/:id` | ❌ Public | Get course by ID |
| `DELETE` | `/api/courses/:id` | ✅ Required | Delete course |
| `GET` | `/api/lessons/:id` | ❌ Public | Get lesson |
| `POST` | `/api/lessons/:id/enrich` | ❌ Public | Generate lesson content |
| `GET` | `/api/youtube?query=` | ❌ Public | Search YouTube |
| `POST` | `/api/tts/:lessonId` | ❌ Public | Generate Hinglish TTS |
| `GET` | `/health` | ❌ Public | Health check |

---

## 🗄️ Database Schema

```
Course
├── title: String
├── description: String
├── creator: String (Auth0 sub)
├── modules: [ObjectId → Module]
└── tags: [String]

Module
├── title: String
├── course: ObjectId → Course
└── lessons: [ObjectId → Lesson]

Lesson
├── title: String
├── content: [Mixed] (heading/paragraph/code/video/mcq blocks)
├── objectives: [String]
├── isEnriched: Boolean
├── hinglishText: String (cached TTS translation)
└── module: ObjectId → Module
```

---

## 👤 Author

Built for the AI-Powered Course Generator Hackathon.
