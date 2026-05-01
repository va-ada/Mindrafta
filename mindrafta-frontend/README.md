# Mindrafta frontend

React 18 + TypeScript + Tailwind, bootstrapped with Create React App. The repo's [root README](../README.md) has the full setup and architecture; this file documents only the per-subproject dev workflow.

## Scripts

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm start` | Run dev server on `:3000` (proxies `/api` to backend by default) |
| `npm run build` | Build a production bundle to `build/` |
| `npm test` | CRA test runner (only the default smoke test today; PRs that add real coverage are welcome) |
| `npx tsc --noEmit` | Type-check without emitting JavaScript |

## Layout

```
src/
├── routes/index.tsx      App router
├── pages/                One file per route (Home, Login, Dashboard, …)
├── components/
│   ├── common/           Buttons, Modal, LoadingSpinner, AIStatusBadge
│   ├── layout/           MainLayout, Sidebar
│   ├── study/            InteractiveConceptMap, DualView, ProcessingStatus
│   └── ui/               Tailwind-styled primitives (Button, Card, Input)
├── context/
│   ├── AuthContext.tsx   user + token, used everywhere
│   └── AIStatusContext.tsx Active AI tier, refreshed every 5 min
├── api/api.ts            Axios client + every request the SPA can issue
└── types/common.ts       Shared types
```

## Environment

`.env` only needs `REACT_APP_API_URL`. The default `http://localhost:5001/api` matches the backend's dev port.
