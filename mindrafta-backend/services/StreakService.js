const Gamification = require('../models/Gamification');

/**
 * StreakService - Gamification and streak tracking
 * Tracks daily study activity and awards XP
 */
class StreakService {

    /**
     * Record a study activity for a user
     * @param {string} userId - User ID
     * @param {string} activityType - Type of activity (view_note, complete_quiz, review_flashcard, etc.)
     * @param {number} xpAmount - XP to award (default based on activity type)
     */
    async recordActivity(userId, activityType, xpAmount = null) {
        const today = new Date().toISOString().split('T')[0];

        // Get or create user gamification data
        let gamification = await Gamification.findOne({ userId });

        if (!gamification) {
            gamification = new Gamification({
                userId,
                currentStreak: 0,
                longestStreak: 0,
                totalXP: 0,
                lastActivityDate: null,
                activities: [],
                badges: []
            });
            await gamification.save();
        }

        // Calculate XP based on activity type
        const xpMap = {
            'view_note': 5,
            'complete_quiz': 20,
            'review_flashcard': 10,
            'upload_document': 15,
            'smart_study': 25,
            'daily_byte_read': 10
        };
        const xp = xpAmount || xpMap[activityType] || 5;

        // Update streak
        const lastDate = gamification.lastActivityDate;
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        let newStreak = gamification.currentStreak;
        if (lastDate === yesterday) {
            // Continuing streak
            newStreak += 1;
        } else if (lastDate === today) {
            // Already recorded today, no change
        } else {
            // Streak broken or first activity
            newStreak = 1;
        }

        // Record the activity
        const activity = {
            type: activityType,
            xp,
            timestamp: new Date()
        };

        // Update gamification data
        gamification.currentStreak = newStreak;
        gamification.longestStreak = Math.max(newStreak, gamification.longestStreak);
        gamification.totalXP += xp;
        gamification.lastActivityDate = today;

        // Add to activities array (limit to last 100)
        gamification.activities.unshift(activity);
        if (gamification.activities.length > 100) {
            gamification.activities = gamification.activities.slice(0, 100);
        }

        await gamification.save();

        // Check for new badges
        constnewBadges = await this._checkBadges(userId);

        return {
            xpAwarded: xp,
            currentStreak: newStreak,
            totalXP: gamification.totalXP,
            newBadges: newBadges || []
        };
    }

    /**
     * Get user's gamification data
     */
    async getStreakData(userId) {
        const gamification = await Gamification.findOne({ userId });

        if (!gamification) {
            return {
                currentStreak: 0,
                longestStreak: 0,
                totalXP: 0,
                badges: [],
                lastActivityDate: null
            };
        }

        const data = gamification.toObject();
        return {
            currentStreak: data.currentStreak,
            longestStreak: data.longestStreak,
            totalXP: data.totalXP,
            badges: data.badges || [],
            lastActivityDate: data.lastActivityDate,
            recentActivities: (data.activities || []).slice(0, 10)
        };
    }

    /**
     * Check and award badges based on achievements
     * Returns array of newly earned badges for notifications
     */
    async _checkBadges(userId) {
        const gamification = await Gamification.findOne({ userId });
        if (!gamification) return [];

        // Get existing badge IDs
        const existingBadgeIds = (gamification.badges || []).map(b =>
            typeof b === 'string' ? b : b.id
        );
        const newBadges = [];

        // === STREAK BADGES ===
        if (gamification.currentStreak >= 3 && !existingBadgeIds.includes('getting_started')) {
            newBadges.push({ id: 'getting_started', name: '🌱 Getting Started', description: '3-day streak achieved!', earnedAt: new Date() });
        }
        if (gamification.currentStreak >= 7 && !existingBadgeIds.includes('week_warrior')) {
            newBadges.push({ id: 'week_warrior', name: '🔥 Week Warrior', description: '7-day streak!', earnedAt: new Date() });
        }
        if (gamification.currentStreak >= 14 && !existingBadgeIds.includes('consistent_learner')) {
            newBadges.push({ id: 'consistent_learner', name: '📚 Consistent Learner', description: '14-day streak!', earnedAt: new Date() });
        }
        if (gamification.currentStreak >= 30 && !existingBadgeIds.includes('month_master')) {
            newBadges.push({ id: 'month_master', name: '🏆 Month Master', description: '30-day streak!', earnedAt: new Date() });
        }

        // === XP MILESTONE BADGES ===
        if (gamification.totalXP >= 50 && !existingBadgeIds.includes('first_steps')) {
            newBadges.push({ id: 'first_steps', name: '👣 First Steps', description: '50 XP earned!', earnedAt: new Date() });
        }
        if (gamification.totalXP >= 100 && !existingBadgeIds.includes('century')) {
            newBadges.push({ id: 'century', name: '💯 Century', description: '100 XP earned!', earnedAt: new Date() });
        }
        if (gamification.totalXP >= 500 && !existingBadgeIds.includes('rising_star')) {
            newBadges.push({ id: 'rising_star', name: '⭐ Rising Star', description: '500 XP earned!', earnedAt: new Date() });
        }
        if (gamification.totalXP >= 1000 && !existingBadgeIds.includes('knowledge_seeker')) {
            newBadges.push({ id: 'knowledge_seeker', name: '🎓 Knowledge Seeker', description: '1000 XP earned!', earnedAt: new Date() });
        }
        if (gamification.totalXP >= 5000 && !existingBadgeIds.includes('scholar')) {
            newBadges.push({ id: 'scholar', name: '🦉 Scholar', description: '5000 XP earned!', earnedAt: new Date() });
        }

        // === ACTIVITY-BASED BADGES ===
        const activities = gamification.activities || [];
        const flashcardReviews = activities.filter(a => a.type === 'review_flashcard').length;
        const quizzes = activities.filter(a => a.type === 'complete_quiz').length;
        const uploads = activities.filter(a => a.type === 'upload_document').length;

        if (flashcardReviews >= 10 && !existingBadgeIds.includes('flashcard_fan')) {
            newBadges.push({ id: 'flashcard_fan', name: '🎴 Flashcard Fan', description: 'Reviewed 10 flashcards!', earnedAt: new Date() });
        }
        if (flashcardReviews >= 100 && !existingBadgeIds.includes('memory_master')) {
            newBadges.push({ id: 'memory_master', name: '🧠 Memory Master', description: 'Reviewed 100 flashcards!', earnedAt: new Date() });
        }
        if (quizzes >= 5 && !existingBadgeIds.includes('quiz_whiz')) {
            newBadges.push({ id: 'quiz_whiz', name: '📝 Quiz Whiz', description: 'Completed 5 quizzes!', earnedAt: new Date() });
        }
        if (uploads >= 5 && !existingBadgeIds.includes('content_creator')) {
            newBadges.push({ id: 'content_creator', name: '📁 Content Creator', description: 'Uploaded 5 documents!', earnedAt: new Date() });
        }

        // Save new badges
        if (newBadges.length > 0) {
            // Mongoose array push
            gamification.badges.push(...newBadges);
            await gamification.save();
        }

        return newBadges;
    }
}

module.exports = new StreakService();
