const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const cron = require('node-cron');
require('dotenv').config();

const app = express();

// Import connection functions (will be called in startServer)
const connectDB = require('./config/db');
const { connectRedis, getCacheStats, isCacheEnabled } = require('./config/redis');

// Create necessary directories
const uploadsDir = path.join(__dirname, 'uploads');
const backupsDir = path.join(__dirname, 'backups');
[uploadsDir, backupsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});


// Enhanced CORS configuration for production deployment
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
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
          : []
        )
      ]
      : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'];

    console.log(`CORS check: Origin ${origin}, Allowed origins:`, allowedOrigins);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.warn(`CORS: Origin ${origin} not allowed`);
      // In production, be more restrictive
      if (process.env.NODE_ENV === 'production') {
        callback(new Error('Not allowed by CORS'));
      } else {
        callback(null, true); // Allow all origins in development
      }
    }
  },
  credentials: true, // Enable credentials for cross-origin requests
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Total-Pages']
}));

// Enhanced middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Add HTTPS redirect for production
  if (process.env.NODE_ENV === 'production' && req.header('x-forwarded-proto') !== 'https') {
    res.redirect(`https://${req.header('host')}${req.url}`);
  } else {
    next();
  }
});

// Static file serving with better security
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res, path) => {
    if (path.endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
    }
  }
}));


// Import Models for stats
const User = require('./models/User');
const Note = require('./models/Note');
const Quiz = require('./models/Quiz');
const Flashcard = require('./models/Flashcard');

// API Health Check
app.get('/api', async (req, res) => {
  try {
    // Get counts asynchronously
    const [userCount, noteCount, quizCount, flashcardCount] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      Quiz.countDocuments(),
      Flashcard.countDocuments()
    ]);

    // Get cache stats
    const cacheStats = await getCacheStats();

    const healthCheck = {
      message: 'Mindrafta AI Learning Co-Pilot API',
      version: '2.1.0',
      status: 'active',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      deployment: 'Render',
      features: {
        synergisticAI: true,
        multiModalInput: true,
        studyToolkit: true,
        socialLearning: true,
        conceptMapping: true,
        redisCaching: isCacheEnabled()
      },
      stats: {
        totalUsers: userCount,
        totalNotes: noteCount,
        totalQuizzes: quizCount,
        totalFlashcards: flashcardCount
      },
      cache: cacheStats
    };
    res.json(healthCheck);
  } catch (err) {
    console.error('Health check error:', err);
    res.status(500).json({ status: 'error', message: 'Database connection failed' });
  }
});

// Route mounting
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/content', require('./routes/content'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/social', require('./routes/social'));
app.use('/api/study', require('./routes/study'));

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    msg: 'API endpoint not found',
    requestedUrl: req.originalUrl,
    availableRoutes: [
      '/api - Health check',
      '/api/auth - Authentication routes',
      '/api/users - User management',
      '/api/content - Content management',
      '/api/ai - AI processing routes',
      '/api/social - Social features',
      '/api/study - Study tools'
    ]
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global Error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Handle specific error types
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, msg: 'Invalid JSON in request body' });
  }

  if (err.code === 'ENOENT') {
    return res.status(404).json({ success: false, msg: 'File not found' });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, msg: 'File too large' });
  }

  res.status(err.status || 500).json({
    success: false,
    msg: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

// Database backup scheduler (runs daily at 2 AM)
if (process.env.NODE_ENV === 'production') {
  cron.schedule('0 2 * * *', () => {
    // MongoDB is used — file-based backup is not applicable.
    // Use mongodump or a managed backup service (e.g., MongoDB Atlas automated backups).
    console.log(`[Cron] Backup check at ${new Date().toISOString()} — MongoDB backups should be configured via your hosting provider.`);
  });
}

// Graceful shutdown
const gracefulShutdown = (signal) => {
  console.log(`${signal} received, shutting down gracefully...`);
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Server startup function
const startServer = async () => {
  // Connect to MongoDB (CRITICAL - fail if this fails)
  try {
    await connectDB();
  } catch (error) {
    console.error('❌ FATAL: MongoDB connection failed:', error.message);
    process.exit(1);
  }

  // Connect to Redis (OPTIONAL - degrade gracefully)
  try {
    await connectRedis();
  } catch (error) {
    console.warn('⚠️ Redis connection failed - caching disabled:', error.message);
    // Continue without Redis - app can function without cache
  }

  // Start server after successful connections
  const PORT = process.env.PORT || 5001;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('\n🚀 Mindrafta AI Learning Co-Pilot Backend Started');
    console.log('='.repeat(50));
    console.log(`🌐 Server URL: ${process.env.NODE_ENV === 'production' ? 'https://mindrafta-backend.onrender.com' : `http://localhost:${PORT}`}`);
    console.log(`📊 API Health: ${process.env.NODE_ENV === 'production' ? 'https://mindrafta-backend.onrender.com' : `http://localhost:${PORT}`}/api`);

    console.log(`📂 Uploads: ${uploadsDir}`);
    console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? '✅ Configured' : '❌ Missing'}`);
    console.log(`🤖 Gemini API: ${process.env.YOUR_GEMINI_API_KEY ? '✅ Ready' : '❌ Missing'}`);
    console.log(`🤖 OpenAI API: ${process.env.YOUR_OPENAI_API_KEY ? '✅ Ready' : '❌ Missing'}`);
    console.log(`👥 Signups: ${process.env.ALLOW_SIGN_UPS === 'true' ? '✅ Enabled' : '🔒 Disabled'}`);
    console.log(`📡 Frontend Allowed: ${process.env.FRONTEND_URLS || 'CORS defaults'}`);
    console.log(`📁 Database: MongoDB`);
    console.log(`🔴 Redis Cache: ${isCacheEnabled() ? '✅ Enabled' : '🔒 Disabled'}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('='.repeat(50));
  });
};

// Start the server
startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;