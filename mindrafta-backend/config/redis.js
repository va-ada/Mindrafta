const Redis = require('ioredis');

let redis = null;
let isConnected = false;

/**
 * Creates and returns the Redis client connection.
 * Gracefully falls back to no-cache mode if Redis unavailable.
 */
const connectRedis = () => {
    if (redis) return redis;

    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

    try {
        redis = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            retryDelayOnFailover: 100,
            enableReadyCheck: true,
            lazyConnect: true,
        });

        redis.on('connect', () => {
            isConnected = true;
            console.log('🔴 Redis connected successfully');
        });

        redis.on('error', (err) => {
            isConnected = false;
            console.warn('⚠️ Redis error (caching disabled):', err.message);
        });

        redis.on('close', () => {
            isConnected = false;
            console.log('🔴 Redis connection closed');
        });

        // Connect (non-blocking)
        redis.connect().catch(() => {
            console.warn('⚠️ Redis not available - caching disabled');
        });

    } catch (error) {
        console.warn('⚠️ Redis initialization failed:', error.message);
        redis = null;
    }

    return redis;
};

/**
 * Check if Redis is available and caching is enabled.
 */
const isCacheEnabled = () => {
    return isConnected && process.env.REDIS_CACHE_ENABLED !== 'false';
};

/**
 * Get a value from cache.
 * @param {string} key - Cache key
 * @returns {Promise<any|null>} Parsed JSON value or null
 */
const getCache = async (key) => {
    if (!isCacheEnabled()) return null;

    try {
        const value = await redis.get(key);
        return value ? JSON.parse(value) : null;
    } catch (error) {
        console.warn('Cache GET error:', error.message);
        return null;
    }
};

/**
 * Set a value in cache with TTL.
 * @param {string} key - Cache key
 * @param {any} value - Value to cache (will be JSON stringified)
 * @param {number} ttlSeconds - Time to live in seconds
 */
const setCache = async (key, value, ttlSeconds = 300) => {
    if (!isCacheEnabled()) return;

    try {
        await redis.setex(key, ttlSeconds, JSON.stringify(value));
    } catch (error) {
        console.warn('Cache SET error:', error.message);
    }
};

/**
 * Delete a key or pattern from cache.
 * @param {string} pattern - Key or pattern to delete
 */
const invalidateCache = async (pattern) => {
    if (!isCacheEnabled()) return;

    try {
        if (pattern.includes('*')) {
            // Pattern-based deletion
            const keys = await redis.keys(pattern);
            if (keys.length > 0) {
                await redis.del(...keys);
                console.log(`Cache invalidated: ${keys.length} keys matching ${pattern}`);
            }
        } else {
            // Single key deletion
            await redis.del(pattern);
        }
    } catch (error) {
        console.warn('Cache invalidation error:', error.message);
    }
};

/**
 * Get cache statistics.
 */
const getCacheStats = async () => {
    if (!isCacheEnabled()) {
        return { status: 'disabled', connected: false };
    }

    try {
        const info = await redis.info('stats');
        const keyspace = await redis.info('keyspace');

        return {
            status: 'enabled',
            connected: true,
            info: info.split('\r\n').slice(0, 10).join(', ')
        };
    } catch (error) {
        return { status: 'error', connected: false, error: error.message };
    }
};

module.exports = {
    connectRedis,
    getCache,
    setCache,
    invalidateCache,
    isCacheEnabled,
    getCacheStats
};
