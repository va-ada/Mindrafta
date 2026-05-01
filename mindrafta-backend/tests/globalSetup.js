/**
 * Global setup: start mongodb-memory-server once per test run, expose its URI
 * via process.env so every test file can connect mongoose to the same fake
 * database without paying the ~3-second startup cost N times.
 */

const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async () => {
  const mongo = await MongoMemoryServer.create();
  global.__MONGO_INSTANCE = mongo;
  process.env.MONGO_URI = mongo.getUri();
  // Persist for child processes / require cache; written to a side file so
  // globalTeardown can read the same instance reference.
  process.env.__MONGO_URI__ = mongo.getUri();

  // Sane env defaults so every required module finds a value.
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-thirty-two-chars-min-aaaaaaaa';
  process.env.ALLOW_SIGN_UPS = 'true';
  process.env.REDIS_CACHE_ENABLED = 'false';
  // Force the AI dispatcher to pick the heuristic tier (deterministic output)
  process.env.YOUR_GEMINI_API_KEY = '';
  process.env.YOUR_OPENAI_API_KEY = '';
  process.env.GEMINI_API_KEY = '';
  process.env.OPENAI_API_KEY = '';
  // Skip transformers.js model boot in tests
  process.env.MINDRAFTA_DISABLE_LOCAL_AI = '1';
};
