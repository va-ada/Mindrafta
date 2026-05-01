/**
 * Express app factory.
 *
 * Defined in its own module so tests (supertest) can mount the app without
 * starting the HTTP listener or connecting to a real MongoDB. `server.js`
 * is responsible for booting connections and listening; this file is
 * responsible only for shape: middleware, routes, error handlers.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { getCacheStats, isCacheEnabled } = require('./config/redis');

const app = express();

// Ensure local upload + backup directories exist (no-op if they already do)
const uploadsDir = path.join(__dirname, 'uploads');
const backupsDir = path.join(__dirname, 'backups');
[uploadsDir, backupsDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// CORS — allow localhost in dev, configurable origins in prod
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    const allowedOrigins = process.env.NODE_ENV === 'production'
      ? [
        'https://mindrafta.com',
        'https://www.mindrafta.com',
        'https://mindrafta-frontend.onrender.com',
        'https://mindrafta-frontend.vercel.app',
        'https://mindrafta-frontend.netlify.app',
        ...(process.env.FRONTEND_URLS
          ? process.env.FRONTEND_URLS.split(',').map(url => url.trim()).filter(Boolean)
          : [])
      ]
      : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'];

    if (allowedOrigins.indexOf(origin) !== -1) return callback(null, true);
    if (process.env.NODE_ENV === 'production') {
      return callback(new Error('Not allowed by CORS'));
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Total-Pages', 'X-AI-Tier']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  if (process.env.NODE_ENV === 'production' && req.header('x-forwarded-proto') !== 'https') {
    return res.redirect(`https://${req.header('host')}${req.url}`);
  }
  next();
});

app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.pdf')) res.setHeader('Content-Type', 'application/pdf');
  }
}));

const User = require('./models/User');
const Note = require('./models/Note');
const Quiz = require('./models/Quiz');
const Flashcard = require('./models/Flashcard');

app.get('/api', async (req, res) => {
  try {
    const [userCount, noteCount, quizCount, flashcardCount] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      Quiz.countDocuments(),
      Flashcard.countDocuments()
    ]);
    const cacheStats = await getCacheStats();
    res.json({
      message: 'Mindrafta AI Learning Co-Pilot API',
      version: '2.1.0',
      status: 'active',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      features: {
        synergisticAI: true,
        multiModalInput: true,
        studyToolkit: true,
        socialLearning: true,
        conceptMapping: true,
        redisCaching: isCacheEnabled(),
        tieredAI: true
      },
      stats: { totalUsers: userCount, totalNotes: noteCount, totalQuizzes: quizCount, totalFlashcards: flashcardCount },
      cache: cacheStats
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Database connection failed' });
  }
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/content', require('./routes/content'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/social', require('./routes/social'));
app.use('/api/study', require('./routes/study'));

// 404 handler for /api/*
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    msg: 'API endpoint not found',
    requestedUrl: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, msg: 'Invalid JSON in request body' });
  }
  if (err.code === 'ENOENT') return res.status(404).json({ success: false, msg: 'File not found' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ success: false, msg: 'File too large' });
  if (process.env.NODE_ENV !== 'test') {
    console.error('Global Error:', err.message);
  }
  res.status(err.status || 500).json({
    success: false,
    msg: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

module.exports = app;
