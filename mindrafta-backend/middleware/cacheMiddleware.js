const { getCache, setCache } = require('../config/redis');

/**
 * Cache middleware factory.
 * Wraps a route handler to check cache before executing and store result after.
 * 
 * @param {Function} keyGenerator - Function to generate cache key from req
 * @param {number} ttlSeconds - Cache TTL in seconds
 * @returns {Function} Express middleware
 * 
 * @example
 * router.get('/dashboard', authMiddleware, cacheMiddleware(
 *   (req) => `user:${req.user.id}:dashboard`,
 *   300 // 5 minutes
 * ), async (req, res) => { ... });
 */
const cacheMiddleware = (keyGenerator, ttlSeconds = 300) => {
    return async (req, res, next) => {
        try {
            const cacheKey = keyGenerator(req);

            // Check cache
            const cachedData = await getCache(cacheKey);
            if (cachedData) {
                console.log(`[Cache HIT] ${cacheKey}`);
                return res.json(cachedData);
            }

            console.log(`[Cache MISS] ${cacheKey}`);

            // Store original json method
            const originalJson = res.json.bind(res);

            // Override res.json to cache the response
            res.json = async (data) => {
                // Only cache successful responses
                if (res.statusCode >= 200 && res.statusCode < 300 && data.success !== false) {
                    await setCache(cacheKey, data, ttlSeconds);
                }
                return originalJson(data);
            };

            next();
        } catch (error) {
            console.warn('Cache middleware error:', error.message);
            next(); // Continue without caching on error
        }
    };
};

/**
 * Generate standard cache keys for common patterns.
 */
const cacheKeys = {
    userDashboard: (req) => `user:${req.user.id}:dashboard`,
    userProfile: (req) => `user:${req.user.id}:profile`,
    userStreak: (req) => `user:${req.user.id}:streak`,
    flashcardStats: (req) => `user:${req.user.id}:flashcard-stats`,
    friendsList: (req) => `user:${req.user.id}:friends`,
    healthCheck: () => 'api:health',
};

/**
 * TTL values in seconds for different cache types.
 */
const cacheTTL = {
    short: 60,        // 1 minute (health check)
    medium: 300,      // 5 minutes (dashboard, streak, stats)
    long: 600,        // 10 minutes (profile, friends)
};

module.exports = {
    cacheMiddleware,
    cacheKeys,
    cacheTTL
};
