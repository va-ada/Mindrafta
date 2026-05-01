# Mindrafta backend

Node 18+, Express 4, Mongoose 9. The repo's [root README](../README.md) has the full setup, architecture, and AI-tier explanation; this file documents only the per-subproject dev workflow.

## Scripts

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start the API on `:5001` with nodemon |
| `npm start` | Start the API (production) |
| `npm test` | Run the Jest + Supertest suite (uses mongodb-memory-server, no external Mongo needed) |
| `npm run seed` | Wipe the configured DB and load demo data (prompts before wiping) |
| `npm run seed:force` | Same, but skips the prompt — for CI / containers |
| `npm run prefetch-models` | Pre-download the local AI model cache (~316 MB), useful for offline demos |

## Layout

```
app.js                  Express app factory (mounted by both server.js and tests)
server.js               Boots Mongo + Redis + listener
config/                 db, redis, cloudinary
middleware/             auth + cache
models/                 Mongoose schemas (User, Note, Flashcard, Quiz, …)
routes/                 /api/auth, /users, /content, /ai, /social, /study
services/               Business logic — AIDispatcher is the entry point for AI
scripts/                Seed + model prefetch
tests/                  Jest test suites
uploads/                Local file uploads (gitignored, contains user data)
.cache/                 Local AI model cache (gitignored, ~316 MB once warm)
```

## Environment

Copy `.env.example` to `.env` and fill in **at minimum** `MONGO_URI` and `JWT_SECRET`. Every other variable is optional — the app degrades gracefully without cloud AI keys, Redis, or Cloudinary.
