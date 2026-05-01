# Legacy frontend file structure (historical, July 2025 snapshot)

> Kept for historical reference only. The current source tree is documented in the root `README.md` under "Project structure". This snapshot predates the Tailwind/MainLayout refactor and the move to `components/{common,ui,layout,study}` and `routes/`.

```
mindrafta-frontend/
├── package.json
├── README.md
├── tsconfig.json
├── public/
│   ├── favicon.ico
│   ├── index.html
│   ├── logo192.png
│   ├── logo512.png
│   ├── manifest.json
│   └── robots.txt
├── src/
│   ├── App.css
│   ├── App.test.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── index.tsx
│   ├── logo.svg
│   ├── react-app-env.d.ts
│   ├── reportWebVitals.ts
│   ├── setupTests.ts
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Button.css
│   │   ├── Card.tsx
│   │   ├── Card.css
│   │   ├── Navbar.tsx
│   │   └── Navbar.css
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Dashboard.css
│   │   ├── History.tsx
│   │   ├── History.css
│   │   ├── Home.tsx
│   │   ├── Home.css
│   │   ├── Login.tsx
│   │   ├── MyNotes.tsx
│   │   ├── MyNotes.css
│   │   ├── Profile.tsx
│   │   ├── Quizzes.tsx
│   │   ├── Quizzes.css
│   │   ├── RecordLecture.tsx
│   │   ├── RecordLecture.css
│   │   ├── Signup.tsx
│   │   ├── UploadNotes.tsx
│   │   └── UploadNotes.css
│   ├── routes/
│   │   ├── index.tsx
│   │   └── ProtectedRoute.tsx
│   ├── styles/
│   │   └── App.css
│   └── utils/
```
