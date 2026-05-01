# Mindrafta

**An AI study companion that works with or without paid AI keys.**

Mindrafta turns lecture audio, PDFs, slides, and pasted text into structured notes, flashcards on a spaced-repetition schedule, multiple-choice quizzes, and interactive concept maps. It's a full-stack TypeScript / Node application — React 18 + Tailwind on the front end, Express + MongoDB + Mongoose on the back end.

The defining feature is the **three-tier AI system**: every AI capability tries a cloud provider first (Gemini → OpenAI), falls back to a small local model (`@xenova/transformers` running ONNX in Node), and finally to deterministic extractive heuristics that always work. The active tier is shown as a badge in the header, so the user always knows what produced their result.

---

## Why Mindrafta — and not ChatGPT, Notion AI, Quizlet, or Anki?

Most "study with AI" tools today are one of three things:

1. **A general chatbot** (ChatGPT, Claude, Gemini) — great at explaining a single concept, useless at remembering you for more than one chat. No spaced repetition, no concept maps, no streak, no notion of "your syllabus."
2. **A note app with an AI button bolted on** (Notion AI, Mem, Obsidian plugins) — every AI feature requires a paid subscription, and your study material lives next to your grocery list.
3. **A purpose-built study tool with no real AI** (Quizlet, Anki, RemNote) — excellent at flashcards or notes, but they expect you to author every card by hand.

Mindrafta is built specifically around the *student workflow*, not the chat workflow:

| | ChatGPT / Claude | Notion AI | Quizlet / Anki | **Mindrafta** |
|---|:---:|:---:|:---:|:---:|
| Drop a 90-min lecture audio → get notes back | ✗ (manual paste) | ✗ | ✗ | ✓ Whisper transcription + dual-stream notes |
| Auto-generated flashcards from your own notes | ~ (manual) | ~ | ✗ | ✓ One click per note |
| Spaced-repetition scheduling (SM-2) | ✗ | ✗ | ✓ | ✓ |
| Interactive concept maps from text | ✗ | ✗ | ✗ | ✓ Hand-rolled SVG, zoom/pan |
| Three-tier AI fallback (works offline / no keys) | ✗ | ✗ | ✗ | ✓ Cloud → Local → Heuristic |
| One ELI5 + College + Expert explanation, side by side | ~ | ✗ | ✗ | ✓ Explain Differently page |
| Streak / XP / badges to keep you coming back | ✗ | ✗ | ~ | ✓ |
| Study with friends + classroom rooms | ✗ | ✗ | ~ | ✓ |
| Open source, self-hostable, MIT-licensed | ✗ | ✗ | ✗ | ✓ |
| Cost to run with zero paid services | $20+/mo (subscription) | $10+/mo | $0 (no AI) | **$0** (heuristic + local model are free) |

**The honest pitch:**

- If you only need a one-off explanation, ChatGPT is fine.
- If you only need flashcards and you'll author them yourself, Anki is unbeatable.
- If you want a *single place* that takes your raw study material and turns it into the entire study loop — notes, cards, quizzes, maps, and a daily plan — and that doesn't disappear behind a paywall the moment you stop paying, Mindrafta is the one I built because nothing else fit.

The AI tier system is the load-bearing differentiator. Run it on a laptop in airplane mode and it still produces flashcards, concept maps, and explanations — just from a small local model or pure-JS heuristics instead of GPT. Every other study app dies the moment its API quota is hit.

---

## How to use Mindrafta (the user journey)

### 1. Get an account
- Open the app and click **Sign Up**. Provide your name, email, password, and optionally course / college / university / learning style. The "course" and "learning style" fields are not cosmetic — the AI uses them to tune analogies (CS examples for a CS student, biology examples for a med student).
- Or, if you just want to look around with realistic data already in place, log in with the demo account: **`demo@mindrafta.com`** / **`demo1234`**.

### 2. Get your study material in
You have three ways to feed Mindrafta:

- **Upload Files** (sidebar → *Upload Files*) — drop a PDF, DOCX, PPTX, audio, or video file. Text is extracted automatically; audio is transcribed with Whisper (or the local Whisper-tiny if no key is set).
- **Audio to Notes** (sidebar → *Audio to Notes*) — record a lecture live in the browser via your microphone. As soon as you stop, Mindrafta transcribes and turns the transcript into notes.
- **AI Studio** (sidebar → *AI Studio*) — paste any text directly. Use the tabs to enhance it, generate flashcards, generate a quiz, or generate a concept map on the fly.

### 3. Turn material into study assets
On the **My Notes** page, every note has buttons to:
- **Generate flashcards** → cards land in the *Flashcards* page on a spaced-repetition schedule.
- **Generate quiz** → multiple-choice quiz with three difficulty tiers and per-question explanations.
- **Generate concept map** → an interactive radial graph saved on the *Concept Maps* page.
- **Dual-stream view** → an analytical (JSON-structured) version on the left, a pedagogical (markdown explanation, analogies, exam tips) version on the right.

### 4. Study, daily
- Open the **Dashboard** to see your streak, recent items, and what's due.
- Open the **Smart Planner** for today's focus, due cards, suggested actions, and a "Daily Byte" — built from your own subjects and your SM-2 schedule.
- Open **Flashcards** to review cards that are due. Rate each from 0–5; the SM-2 algorithm reschedules them to maximise retention with the fewest reviews.
- Open **Quizzes** to test yourself.
- Stuck on a single concept? Open **Explain Differently**, paste the term, and read three explanations side by side (ELI5 / college / expert). Save the best as a note.

### 5. Study with people
- **Friends** page — send/accept friend requests by email.
- **Classroom** page — create a study room, copy the invite code, share it.
- **Share a note** — from My Notes, share with a friend or with a whole classroom.

### 6. Track your progress
- The **Profile** page lets you edit your details and see your streak, total XP, and earned badges. You can change your password from the same page.
- The **Activity** page is your full history.

### Reading the AI status badge (top-right of the header)

| Colour | Meaning | What to expect |
|---|---|---|
| 🟢 Cloud AI | A real Gemini / OpenAI key is set and reachable | Best quality, ~1–3 s per request |
| 🟡 Local AI | No key set; small Hugging Face model running locally | First run downloads ~316 MB; subsequent calls ~5–10 s |
| 🔴 Heuristic | Local model failed (e.g. offline first run) | Pure-JS extractive output, <100 ms, honest but limited |
| ⚪ Checking… | Status hasn't been fetched yet | Refresh in a moment |

**Anything you generate that is AI-produced carries an "AI-generated — review before saving" caption** so you don't ship hallucinations into your study notes. This is intentional. Treat the output as a first draft, not a fact.

---

## Features

- **Auth** — email + password signup/login with JWT (8 h expiry, bcrypt password hashing)
- **Notes** — upload PDF / DOCX / PPTX / audio / video; text is extracted with `pdf-parse` / `mammoth`
- **Dual-stream AI notes** — every note can be processed into an analytical (JSON-structured) view and a pedagogical (markdown explanation) view side by side
- **Flashcards** — auto-generated from notes, scheduled with the SM-2 spaced-repetition algorithm
- **Quizzes** — multiple-choice with three difficulty tiers (basics / optional / rare) and per-question explanations
- **Concept maps** — interactive radial SVG graphs, generated per note and listed on a dedicated page
- **Smart Study Planner** — daily focus, due-card count, and suggested actions based on your streak
- **Explain Differently** — paste any term and get ELI5 / college / expert explanations side by side
- **Gamification** — streak, XP, badges (extensible)
- **Social** — friend requests, classroom rooms with invite codes, note sharing
- **AI status badge** — green (cloud) / amber (local) / red (heuristic), always visible in the header

---

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, TypeScript, react-router-dom v6, Tailwind CSS, framer-motion, react-hook-form, react-hot-toast |
| Backend | Node 18+, Express 4, Mongoose 9, JWT, bcryptjs, multer, express-validator |
| AI — cloud | Google Gemini, OpenAI GPT, OpenAI Whisper |
| AI — local | `@xenova/transformers` running `distilbart-cnn-6-6`, `flan-t5-small`, `whisper-tiny.en` |
| Storage | MongoDB (Atlas free tier or local), optional Cloudinary for files, optional Redis for cache |
| Tests | Jest 29, Supertest, mongodb-memory-server |

---

## Architecture

```
                 ┌─────────────────────────────────────────┐
  React 18  ───▶ │  /api/...                               │
                 │  Express + Mongoose                     │
                 │                                          │
                 │  ┌────────────────────────────────────┐  │
                 │  │  AIDispatcher                      │  │
                 │  │   ↓ tries each tier in order       │  │
                 │  │  1. Cloud (Gemini → OpenAI)        │  │
                 │  │  2. Local (Transformers.js ONNX)   │  │
                 │  │  3. Heuristic (pure JS)            │  │
                 │  └────────────────────────────────────┘  │
                 └────────────┬────────────────────────────┘
                              │
                  ┌───────────▼───────────┐
                  │      MongoDB          │
                  │   users, notes,       │
                  │   flashcards, ...     │
                  └───────────────────────┘
```

Every cloud call is wrapped in a 5-minute health check. If keys are absent or
the cloud refuses (quota, rate limit, network), the request silently falls
through to the next tier — the user just sees a different colour on the AI
badge and (optionally) a one-time toast.

---

## Quickstart (run it locally in 5 minutes)

### Prerequisites

- **Node 18+**
- **MongoDB** — either install locally (`brew install mongodb-community` on macOS) or use a free [Atlas](https://www.mongodb.com/atlas/database) cluster
- ~250 MB free disk for the local AI model cache (only used if you don't have cloud AI keys)
- No AI API keys are required to run the app. Add them later for higher-quality output.

### One-time setup

```bash
git clone https://github.com/va-ada/Mindrafta.git
cd Mindrafta

# 1) Backend
cd mindrafta-backend
cp .env.example .env
# Edit .env: set MONGO_URI to your local or Atlas URI, and JWT_SECRET to a 32+ char string.
npm install

# 2) Frontend
cd ../mindrafta-frontend
cp .env.example .env
# Default REACT_APP_API_URL=http://localhost:5001/api works for local dev.
npm install
```

### Seed a demo user (recommended on first run)

```bash
cd mindrafta-backend
npm run seed:force
```

This creates `demo@mindrafta.com` (password `demo1234`) with four notes, twenty
flashcards on a realistic SM-2 schedule, two quizzes, four concept maps, a
streak, two badges, and a CS Study Group classroom — enough that the dashboard
looks alive on first load.

### Run

In two terminals:

```bash
# Terminal 1
cd mindrafta-backend && npm run dev

# Terminal 2
cd mindrafta-frontend && npm start
```

Open <http://localhost:3000>, log in as `demo@mindrafta.com / demo1234`, and follow the **How to use Mindrafta** journey above.

---

## Environment variables

### Backend (`mindrafta-backend/.env`)

| Variable | Required | Default | What it does |
|---|---|---|---|
| `PORT` | no | `5001` | API server port |
| `NODE_ENV` | no | `development` | Affects CORS, logging, error messages |
| `MONGO_URI` | **yes** | — | MongoDB connection string |
| `JWT_SECRET` | **yes** | — | Min 32 characters; used to sign session tokens |
| `ALLOW_SIGN_UPS` | no | `true` | Set to `false` to lock signup in production |
| `YOUR_GEMINI_API_KEY` | no | — | Enables cloud-tier AI via Gemini |
| `YOUR_OPENAI_API_KEY` | no | — | Enables cloud-tier AI via OpenAI + Whisper |
| `CLOUDINARY_CLOUD_NAME` | no | — | If unset, files are stored under `uploads/` |
| `CLOUDINARY_API_KEY` | no | — | |
| `CLOUDINARY_API_SECRET` | no | — | |
| `REDIS_URL` | no | — | Optional response cache |
| `REDIS_CACHE_ENABLED` | no | `false` | Toggle for the cache middleware |
| `FRONTEND_URLS` | no | — | Comma-separated origins for production CORS |

### Frontend (`mindrafta-frontend/.env`)

| Variable | Required | Default | What it does |
|---|---|---|---|
| `REACT_APP_API_URL` | **yes** | `http://localhost:5001/api` | Where the SPA looks for the API |

---

## AI tier system in practice

| Cloud key set? | Internet on first run? | Resulting tier | What you'll see |
|---|---|---|---|
| Yes (key valid) | — | **Cloud** | Green badge. Highest quality. ~1–3 s per request. |
| No (or invalid key) | Yes | **Local** | Amber badge. First call downloads ~316 MB of small models. ~5–10 s per request. Good for summarisation. |
| No | No (offline first run) | **Heuristic** | Red badge. Pure-JS extractive output. <100 ms. Honest but limited; great for tests and CI. |

Pre-warm the local model cache before going offline:

```bash
cd mindrafta-backend
npm run prefetch-models
```

The cache lives at `mindrafta-backend/.cache/transformers/` and is `.gitignore`d.

---

## Project structure

```
mindrafta/
├── mindrafta-backend/
│   ├── app.js                    Express app (used by tests + server)
│   ├── server.js                 Boots Mongo + Redis, starts listener
│   ├── routes/                   /api/auth, /users, /content, /ai, /social, /study
│   ├── services/
│   │   ├── AIDispatcher.js       Cloud → Local → Heuristic router
│   │   ├── HeuristicAIService.js Pure-JS fallback (always works)
│   │   ├── LocalAIService.js     transformers.js wrapper
│   │   ├── aiService.js          Gemini + OpenAI HTTP shims
│   │   ├── AudioTranscriptionService.js
│   │   ├── AIQuizGenerator.js
│   │   ├── SynergisticAICore.js
│   │   ├── SpacedRepetitionService.js   SM-2
│   │   ├── StreakService.js
│   │   └── SmartAgendaService.js
│   ├── models/                   Mongoose schemas
│   ├── middleware/
│   ├── scripts/seed.js           Demo data
│   └── tests/                    Jest + supertest
├── mindrafta-frontend/
│   ├── src/
│   │   ├── routes/index.tsx      App router
│   │   ├── pages/                One file per route
│   │   ├── components/
│   │   │   ├── common/           Buttons, modals, badges
│   │   │   ├── layout/           MainLayout + Sidebar
│   │   │   ├── study/            InteractiveConceptMap, DualView
│   │   │   └── ui/               Tailwind-styled primitives
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   └── AIStatusContext.tsx
│   │   └── api/api.ts
│   └── public/
├── docs/
│   └── legacy-file-structure.md  Historical snapshot
├── render.yaml                   Render Blueprint deploy config
├── LICENSE                       MIT
├── CONTRIBUTING.md
├── SECURITY.md
└── README.md                     This file
```

---

## Testing

```bash
cd mindrafta-backend
npm test
```

The suite uses `mongodb-memory-server` for isolation — no external services required. ~30 supertest cases across:

- `tests/auth.test.js` — signup, login, token verification, password change
- `tests/users.test.js` — profile fetch + update, study plan
- `tests/ai.test.js` — heuristic-tier output for `/generate-notes`, `/concept-map`, `/explain`, `/generate`, `/status`
- `tests/study.test.js` — flashcards, SM-2 review scheduling, quiz generation
- `tests/social.test.js` — friend requests, classrooms, invite codes
- `tests/seed.test.js` — verifies the seed script's data shape against schemas

Tests force the AI dispatcher into the heuristic tier (no model download, no network) so they run in seconds.

---

## Deployment

`render.yaml` is a Render Blueprint that defines both services (Node API and a static SPA). After forking:

1. In Render, create a new **Blueprint** pointing at your fork.
2. Set the `MONGO_URI` env var to your Atlas cluster.
3. Set `YOUR_GEMINI_API_KEY` (and/or `YOUR_OPENAI_API_KEY`) if you want cloud-tier AI.
4. Set `CLOUDINARY_*` if you want files persisted to Cloudinary instead of the ephemeral container disk.

The frontend can also deploy on Vercel or Netlify as an SPA — just set `REACT_APP_API_URL` to the Render backend URL.

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). The short version: branch from `main`, write or update a test, keep changes focused, open a PR.

## Security

See [SECURITY.md](./SECURITY.md). Never commit `.env`. Real API keys must be rotated immediately if leaked.

## License

[MIT](./LICENSE) — © 2026 Aditya Soni.
