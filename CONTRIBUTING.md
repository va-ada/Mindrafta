# Contributing

Mindrafta is small enough that contributing is straightforward. The aim of this document is to keep that true as it grows.

## Setting up

```bash
git clone https://github.com/va-ada/Mindrafta.git
cd Mindrafta

# Backend
cd mindrafta-backend
cp .env.example .env   # then edit MONGO_URI + JWT_SECRET
npm install
npm run seed:force
npm run dev

# Frontend (separate terminal)
cd mindrafta-frontend
cp .env.example .env
npm install
npm start
```

The full quick-start lives in the [README](./README.md).

## Branching

- Branch off `main`. Use a topic-style name: `fix/concept-map-overflow`, `feat/explain-export`, `docs/readme-screenshot`.
- One PR per concern. Refactors and feature work do not share a branch.
- Rebase rather than merge `main` into your branch.

## Code style

- TypeScript on the frontend (`prefer const`, no `any` unless genuinely unknown).
- Plain JavaScript on the backend; type contracts captured by JSDoc when non-obvious.
- Tailwind classes inline, no bespoke CSS unless a component (`InteractiveConceptMap`) needs it.
- No commented-out code in commits. No `console.log` left in production paths.
- Frontend folder layout: `pages/` is one file per route, `components/{common,ui,layout,study}` for everything reused.

## Tests

- **Add or update a test for any logic change.** Backend tests use Jest + Supertest. Frontend testing is intentionally light right now — call this out in your PR if your change makes a frontend test useful.
- Run the suite locally before pushing:
  ```bash
  cd mindrafta-backend && npm test
  cd ../mindrafta-frontend && npx tsc --noEmit && npm run build
  ```
- The backend test suite uses `mongodb-memory-server` — no external MongoDB needed.

## AI features

When adding or modifying any AI-powered surface:

1. The feature must work end-to-end with no API keys (heuristic tier).
2. The feature must surface the active AI tier to the user (use `<AIStatusBadge />`).
3. AI-generated content shown to the user must carry an "AI-generated — review before saving" caption.

These aren't suggestions — they're the contract that lets us claim the app works without paid services.

## Commit messages

Plain prose, imperative mood, present tense. Example:

```
Add /api/ai/explain endpoint with three reading levels

The cloud branch parses a single JSON response. The local branch loops
flan-t5-small once per level. The heuristic branch uses templates so
unit tests can assert exact strings.
```

## Reporting bugs

Open a GitHub issue with:
- What you expected
- What you got
- Steps to reproduce
- Output of `node -v`, `npm -v`, and your OS
- The active AI tier (click the badge in the header)

## Reporting security issues

See [SECURITY.md](./SECURITY.md) — do not file public issues for security bugs.
