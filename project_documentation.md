# Mindrafta - Project Documentation

## 1. Project Overview
Mindrafta is an AI-powered learning co-pilot designed to enhance the educational experience through intelligent features like automated note-taking, quiz generation, flashcards, concept mapping, and social learning. It consists of a React-based frontend and a Node.js/Express backend, using MongoDB for data storage and OpenAI/Gemini for AI processing.

## 2. Technology Stack

### Frontend (`mindrafta-frontend`)
- **Framework**: React (v18)
- **Language**: TypeScript
- **Styling**: Vanilla CSS / CSS Modules (component-specific `.css` files)
- **Routing**: React Router DOM (v6)
- **State Management**: React Context (`AuthContext`)
- **Key Libraries**: 
  - `axios`: API Request handling
  - `framer-motion`: UI Animations
  - `react-hot-toast`: User notifications
  - `react-markdown`: Rendering markdown content
  - `mammoth` / `pdf-parse`: Document processing
  - `react-dropzone`: Drag & drop file uploads

### Backend (`mindrafta-backend`)
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (via Mongoose ODM)
- **Caching**: Redis (Optional layer)
- **Authentication**: JWT (JSON Web Tokens)
- **File Storage**: Cloudinary (Cloud) & Local Uploads `uploads/`
- **AI Integration**: OpenAI & Google Gemini (with Fallback Mock Mode)
- **Background Tasks**: node-cron (Database backups)

## 3. Frontend Architecture

The frontend is organized by feature-centric pages.

### Core Structure
- **Entry Point**: `src/index.tsx`
- **Main Component**: `src/App.tsx` - Handles global theme (light/dark) and layout.
- **Routing**: `src/routes/index.tsx` - Defines Public vs Protected routes.

### Pages & Detailed Features

#### 1. **Authentication**
- **Login** (`/login`): User authentication.
- **Signup** (`/signup`): New user registration.
- **PublicRoute/ProtectedRoute**: Wrappers that redirect users based on auth state.

#### 2. **Dashboard (`/dashboard`)**
- Central hub.
- Displays stats, quick actions, and recent activity.
- Theme toggling support.

#### 3. **AI Studio (`/ai-studio`)**
- **Core Feature**: Interface for interacting with the AI.
- Users can send prompts and receive enhanced content.
- Uses `/api/ai/generate` endpoint.

#### 4. **Note Taking & Documents**
- **My Notes** (`/my-notes`): Lists all user notes. Support for searching/filtering.
- **Upload Notes** (`/upload`):
  - Interface to upload PDF/DOCX files.
  - Files are processed and stored.
- **Audio To Notes** (`/audio-notes`):
  - **Function**: Converts audio lectures to structured notes.
  - **Process**: Upload audio -> Transcription (Whisper) -> Note Generation (Synergistic AI).
- **Record Lecture** (`/record-lecture`): Live audio recording capability.
- **Document Explorer**: Reusable component to browse user files.

#### 5. **Study Tools**
- **Flashcards** (`/flashcards`):
  - Feature to view, flip, and study flashcards.
  - Likely supports AI generation from notes.
- **Quizzes** (`/quizzes`):
  - Interactive quiz interface.
  - Questions likely generated via AI based on study material.
- **Concept Maps** (`/concept-maps`):
  - **Visualizer**: Renders knowledge graphs.
  - **AI Generation**: Backend generates hierarchical JSON structure from text notes.

#### 6. **Social Learning**
- **Classroom** (`/classroom`): Collaborative space (implied).
- **Friends** (`/friends`): Manage social connections.

#### 7. **User Profile (`/profile`)**
- View and edit user details.

## 4. Backend Architecture & API

The backend exposes a REST API and handles complex logic like AI orchestration and file processing.

### Key Directories
- `models/`: Mongoose Schemas (User, Note, Quiz, Flashcard).
- `services/`: Business logic isolated from routes (e.g., `aiService.js`, `SynergisticAICore.js`).
- `middleware/`: `authMiddleware.js` (JWT verification), `upload` (Multer config).

### AI Service (`routes/ai.js` & `services/`)
- **SynergisticAICore**: Advanced logic to process prompts using dual-model approaches or refined prompting strategies.
- **AudioTranscriptionService**: Handles audio file transcription (Whisper).
- **Mock Fallback**: If API keys are missing, the system automatically degrades to returning mock data (e.g., pre-written summaries, quizzes) to allow development without costs.

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| **Auth** | | |
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user & get token |
| **AI** | | |
| POST | `/api/ai/transcribe` | Transcribe audio file (Whisper) |
| POST | `/api/ai/generate-notes` | Generate notes from transcript/text |
| POST | `/api/ai/generate` | Generic text generation |
| POST | `/api/ai/concept-map` | Generate concept map JSON structure |
| **Content** | | |
| POST | `/api/content/upload` | Upload document files |
| GET | `/api/content/files` | List user files |

## 5. Configuration & Setup

### Environment Variables (.env)
- `PORT`: Server port (default 5001)
- `NODE_ENV`: development / production
- `MONGODB_URI`: Connection string
- `JWT_SECRET`: Secret for signing tokens
- `YOUR_OPENAI_API_KEY`: OpenAI Key
- `YOUR_GEMINI_API_KEY`: Google Gemini Key
- `CLOUDINARY_*`: Cloudinary credentials

### Scripts
- `npm start`: Run server
- `npm run dev`: Run with nodemon (auto-restart)
- `npm run setup`: Create necessary local folders (`uploads`, `logs`)

## 6. Deployment
- **CORS Config**: Configured to allow specific frontend domains (Production) or localhost (Development).
- **Health Check**: `GET /api` returns system status, version, and cache stats.
