# MINDRAFTA

### Your AI-Powered Study Co-Pilot

Mindrafta is a full-stack intelligent learning platform that transforms how students study. Upload your lecture notes, audio recordings, or documents — and Mindrafta's dual-AI engine (Google Gemini + OpenAI GPT-4) generates structured study materials, flashcards with spaced repetition, quizzes, and concept maps. Built-in gamification, social features, and a smart daily agenda keep you on track.

---

## Features

### AI-Powered Notes
- **Synergistic Dual-Brain Processing** — Every note is processed through two AI lenses:
  - **Analytical View** — Structured JSON output with summaries, definitions, formulas, and comparisons
  - **Pedagogical View** — Rich markdown with analogies, exam tips, memory tricks, and a "Daily Byte" micro-lesson
- Master synthesis combines both perspectives into optimized study material

### Multi-Modal Content Input
- Upload **PDF, DOCX, PPTX, TXT** documents with automatic text extraction
- **Audio/Video transcription** via OpenAI Whisper API
- Record lectures directly in the browser
- Direct text input through AI Studio

### Flashcards & Spaced Repetition
- AI-generated flashcards from any note content
- **SM-2 spaced repetition algorithm** for optimal review scheduling
- Due-card prioritization based on overdue status and difficulty
- Mastery tracking with detailed statistics (accuracy, ease factor, intervals)
- 0–5 quality rating system per review

### Quiz Generation
- AI-generated multiple-choice quizzes with explanations for each answer
- **Three-tier difficulty system**: Basics (50%), Optional (30%), Rare (20%)
- Plausible distractors modeled on common misconceptions
- Configurable question count and difficulty level

### Concept Maps
- AI-generated hierarchical visual knowledge maps
- Interactive node-based exploration of topic relationships

### Smart Agenda
- Personalized daily study plan generated from your data
- Suggestions based on due flashcards, streak level, and recent activity
- Time-based greetings and motivational focus messages
- Includes a "Daily Byte" — a 2-3 sentence AI-generated learning nugget

### Gamification
- **Study streaks** with timezone-aware daily tracking
- **XP system** — Earn 5–25 XP per activity (viewing notes, completing quizzes, reviewing flashcards)
- **12+ badges** across categories: streak milestones, XP thresholds, and activity goals
- Recent activity feed on dashboard

### Social Learning
- **Friends** — Send, accept, and manage friend requests by email
- **Classrooms** — Create study groups with auto-generated 8-character invite codes
- **Note sharing** — Share notes with friends, classrooms, or publicly with permission controls

### Infrastructure
- **Cloud storage** via Cloudinary with automatic local fallback
- **Redis caching** (optional) with graceful degradation — TTL-based expiration and pattern-based invalidation
- **Scheduled tasks** via node-cron
- Secure JWT authentication with bcrypt password hashing

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Framer Motion, React Router v6, Axios, react-hook-form, react-hot-toast |
| **Backend** | Express.js, Mongoose (MongoDB), ioredis (Redis), node-cron, Multer |
| **AI / ML** | Google Gemini 2.5 Flash, OpenAI GPT-4, OpenAI Whisper |
| **Storage** | Cloudinary (cloud), Multer (local uploads) |
| **Auth** | JSON Web Tokens, bcryptjs |
| **Document Processing** | pdf-parse, mammoth (DOCX) |
| **Deployment** | Render (backend), Vercel / Netlify (frontend) |

---

## Project Structure

```
mindrafta/
├── mindrafta-backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   ├── redis.js              # Redis client & cache helpers
│   │   └── cloudinary.js         # Cloudinary SDK config
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification
│   │   └── cacheMiddleware.js    # Redis caching wrapper
│   ├── models/                   # Mongoose schemas (10 models)
│   │   ├── User.js
│   │   ├── Note.js
│   │   ├── Flashcard.js
│   │   ├── Quiz.js
│   │   ├── History.js
│   │   ├── Friendship.js
│   │   ├── FriendRequest.js
│   │   ├── Classroom.js
│   │   ├── SharedNote.js
│   │   └── Gamification.js
│   ├── routes/                   # API endpoints
│   │   ├── auth.js               # Signup, login, get user
│   │   ├── users.js              # Dashboard, profile, streak
│   │   ├── content.js            # Note CRUD, upload, process
│   │   ├── ai.js                 # Transcription, generation
│   │   ├── study.js              # Flashcards, quizzes, SR
│   │   └── social.js             # Friends, classrooms, sharing
│   ├── services/                 # Business logic (10 services)
│   │   ├── aiService.js          # Gemini & OpenAI API wrappers
│   │   ├── SynergisticAICore.js  # Dual-prompt note processing
│   │   ├── AIQuizGenerator.js    # Quiz generation engine
│   │   ├── AudioTranscriptionService.js
│   │   ├── TextExtractionService.js
│   │   ├── CloudStorageService.js
│   │   ├── SpacedRepetitionService.js  # SM-2 algorithm
│   │   ├── StreakService.js      # Gamification & badges
│   │   ├── SmartAgendaService.js # Daily study suggestions
│   │   └── ComprehensiveStudyFramework.js
│   ├── server.js                 # Express app entry point
│   └── package.json
├── mindrafta-frontend/
│   ├── src/
│   │   ├── api/                  # Centralized Axios client
│   │   ├── components/           # Reusable UI components
│   │   ├── context/              # AuthContext (state management)
│   │   ├── pages/                # 19 route pages
│   │   ├── routes/               # React Router config & guards
│   │   ├── services/             # Client-side logic
│   │   ├── types/                # TypeScript interfaces
│   │   └── styles/               # Global & component styles
│   ├── tailwind.config.js
│   └── package.json
├── render.yaml                   # Render deployment config
└── README.md
```

---

## Getting Started

### Prerequisites

| Requirement | Required | Notes |
|-------------|----------|-------|
| Node.js >= 14 | Yes | Runtime |
| MongoDB | Yes | Local instance or MongoDB Atlas |
| Git | Yes | Version control |
| Redis | No | Caching (app works without it) |
| Google Gemini API Key | No | AI features (mock fallback available) |
| OpenAI API Key | No | Whisper transcription + GPT-4 (mock fallback available) |
| Cloudinary Account | No | Cloud file storage (local fallback available) |

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/mindrafta.git
cd mindrafta

# Install backend dependencies
cd mindrafta-backend
npm install

# Install frontend dependencies
cd ../mindrafta-frontend
npm install
```

### Environment Setup

Copy the example env files and fill in your values:

```bash
# Backend
cp mindrafta-backend/.env.example mindrafta-backend/.env

# Frontend
cp mindrafta-frontend/.env.example mindrafta-frontend/.env
```

At minimum, set these in the **backend** `.env`:

```env
PORT=5001
MONGO_URI=mongodb://localhost:27017/mindrafta
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters_long
```

And in the **frontend** `.env`:

```env
REACT_APP_API_URL=http://localhost:5001/api
```

### Running the App

```bash
# Terminal 1 — Backend (with hot reload)
cd mindrafta-backend
npm run dev

# Terminal 2 — Frontend
cd mindrafta-frontend
npm start
```

The frontend opens at `http://localhost:3000` and the backend runs at `http://localhost:5001`.

---

## Environment Variables

### Backend

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | Yes | `5001` | Server port |
| `NODE_ENV` | No | `development` | Environment mode |
| `MONGO_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | JWT signing secret (min 32 chars) |
| `REDIS_CACHE_ENABLED` | No | `false` | Enable Redis caching |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection URL |
| `YOUR_GEMINI_API_KEY` | No | — | Google Gemini API key |
| `YOUR_OPENAI_API_KEY` | No | — | OpenAI API key (Whisper + GPT-4) |
| `CLOUDINARY_CLOUD_NAME` | No | — | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | No | — | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | No | — | Cloudinary API secret |
| `FRONTEND_URLS` | No | `http://localhost:3000` | Allowed CORS origins (comma-separated) |
| `ALLOW_SIGN_UPS` | No | `true` | Enable/disable new user registration |
| `DEFAULT_TIMEZONE` | No | `UTC` | Default timezone for streak calculations |

### Frontend

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `REACT_APP_API_URL` | Yes | — | Backend API base URL |
| `REACT_APP_DEBUG` | No | `false` | Enable debug logging |
| `REACT_APP_ENABLE_SOCIAL_FEATURES` | No | — | Toggle social features |
| `REACT_APP_ENABLE_AI_STUDIO` | No | — | Toggle AI Studio page |
| `REACT_APP_ENABLE_AUDIO_NOTES` | No | — | Toggle audio notes feature |

---

## API Overview

All endpoints are prefixed with `/api`. Protected routes require a `Bearer <token>` header.

### Authentication — `/api/auth`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/signup` | Register a new user |
| POST | `/login` | Authenticate and receive JWT |
| GET | `/user` | Get current authenticated user |

### Users — `/api/users`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Personalized dashboard (stats, agenda, streak) |
| GET | `/profile` | User profile with study statistics |
| PUT | `/profile` | Update profile fields |
| GET | `/history` | Paginated activity log |
| GET | `/streak` | Gamification streak data and badges |
| POST | `/activity` | Record a study activity and earn XP |

### Content — `/api/content`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notes` | List notes with search and filter |
| GET | `/notes/:id` | Get single note details |
| POST | `/upload` | Upload and auto-extract a file |
| POST | `/notes/:id/process` | AI-process a note (transcribe + dual analysis) |
| PUT | `/notes/:id` | Update note metadata |
| DELETE | `/notes/:id` | Delete note and clean up files |

### AI — `/api/ai`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/transcribe` | Transcribe audio via Whisper |
| POST | `/generate-notes` | Generate dual-view AI notes |
| POST | `/generate` | General AI content generation |
| POST | `/concept-map` | Generate a concept map from text |

### Study — `/api/study`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/flashcards/generate` | AI-generate flashcards from content |
| GET | `/flashcards` | List flashcards with filters |
| GET | `/flashcards/due` | Get cards due for spaced repetition |
| GET | `/flashcards/stats` | Spaced repetition statistics |
| POST | `/flashcards/:id/review` | Submit review rating (0–5) |
| POST | `/quizzes/generate` | AI-generate a quiz |
| GET | `/quizzes` | List quizzes |

### Social — `/api/social`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/friends` | List friends |
| POST | `/friends/request` | Send friend request by email |
| GET | `/friends/requests` | Pending friend requests |
| POST | `/friends/requests/:id/respond` | Accept or decline a request |
| GET | `/classrooms` | List classrooms |
| POST | `/classrooms` | Create a new classroom |
| POST | `/classrooms/join` | Join via invite code |
| POST | `/notes/share` | Share a note |
| GET | `/notes/shared` | Get notes shared with you |

---

## Architecture Highlights

### Synergistic Dual-AI Processing
Every uploaded note passes through a dual-prompt pipeline. A low-temperature analytical prompt produces structured JSON (summaries, definitions, formulas). A high-temperature pedagogical prompt generates engaging markdown (analogies, exam tips, memory tricks). A master synthesis step combines both into a unified study resource.

### SM-2 Spaced Repetition
Flashcard reviews use the SuperMemo SM-2 algorithm. Each review updates the card's ease factor, interval, and next review date. Cards rated below quality 3 reset to the beginning. The system prioritizes overdue cards and tracks mastery statistics.

### Timezone-Aware Streaks
Streak calculations use the user's configured timezone to determine "today" and "yesterday" accurately. All streak updates use atomic MongoDB aggregation pipelines to prevent race conditions.

### Caching Strategy
Redis is fully optional. When enabled, user-specific cache keys (dashboard, profile, streak, flashcard stats, friends list) are stored with configurable TTLs (60s–600s). Cache invalidation uses pattern matching to clear related keys when data changes.

### Graceful Degradation
Every external dependency has a fallback: AI processing returns intelligent mock responses when API keys are missing, file storage falls back to local disk when Cloudinary is unconfigured, and the app runs without Redis caching entirely.

---

## Deployment

### Render (Backend)

The included `render.yaml` defines the backend as a Node.js web service. Set all required environment variables in the Render dashboard.

### Vercel / Netlify (Frontend)

Build the frontend with `npm run build` and deploy the `build/` directory. Set `REACT_APP_API_URL` to your deployed backend URL.

### Environment Checklist

1. Set `MONGO_URI` to your MongoDB Atlas connection string
2. Set `JWT_SECRET` to a strong random string (32+ characters)
3. Set `FRONTEND_URLS` to your deployed frontend domain(s)
4. Set `NODE_ENV=production` on the backend
5. Configure API keys for full AI functionality (optional)

---

## License

ISC
