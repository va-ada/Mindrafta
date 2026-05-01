/**
 * Server bootstrap.
 *
 * Boots MongoDB + Redis, then starts the express app from `app.js` listening
 * on the configured port. This file is the entry point used by `npm start`
 * and `npm run dev` (via nodemon). Tests bypass it and import `app.js`
 * directly so they don't pay the connection cost.
 */

require('dotenv').config();
const cron = require('node-cron');

const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const app = require('./app');

if (process.env.NODE_ENV === 'production') {
  cron.schedule('0 2 * * *', () => {
    // MongoDB Atlas / hosted backups should run independently. This cron is
    // a placeholder so future scheduled tasks have a clear hook.
    console.log(`[Cron] Daily check ran at ${new Date().toISOString()}`);
  });
}

const gracefulShutdown = (signal) => {
  console.log(`${signal} received, shutting down gracefully...`);
  process.exit(0);
};
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

const startServer = async () => {
  if (!process.env.MONGO_URI) {
    console.error('FATAL: MONGO_URI is not set. Configure your .env file (see .env.example).');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('FATAL: JWT_SECRET must be set and at least 32 characters.');
    process.exit(1);
  }

  try {
    await connectDB();
  } catch (error) {
    console.error('FATAL: MongoDB connection failed:', error.message);
    process.exit(1);
  }

  try {
    await connectRedis();
  } catch (error) {
    console.warn('Redis unavailable — caching disabled:', error.message);
  }

  const PORT = process.env.PORT || 5001;
  app.listen(PORT, '0.0.0.0', () => {
    console.log('Mindrafta backend listening');
    console.log(`Local:        http://localhost:${PORT}/api`);
    console.log(`Environment:  ${process.env.NODE_ENV || 'development'}`);
  });
};

startServer();
