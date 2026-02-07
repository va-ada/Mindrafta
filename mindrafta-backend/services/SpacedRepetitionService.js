/**
 * SpacedRepetitionService - SM-2 Algorithm Implementation
 * Based on SuperMemo SM-2 algorithm for optimal learning intervals
 */

class SpacedRepetitionService {

    /**
     * Quality ratings for user feedback
     */
    static QUALITY = {
        AGAIN: 0,    // Complete blackout
        HARD: 2,     // Correct, but with difficulty
        GOOD: 3,     // Correct with some hesitation
        EASY: 5      // Perfect recall
    };

    /**
     * Calculate next review date using SM-2 algorithm
     * @param {Object} card - Current card state
     * @param {number} quality - User rating (0-5)
     * @returns {Object} Updated card state
     */
    static calculateNextReview(card, quality) {
        // Initialize defaults if not present
        let easeFactor = card.easeFactor || 2.5;
        let interval = card.interval || 1;
        let repetitions = card.repetitions || 0;

        // If quality is less than 3, reset (card was forgotten)
        if (quality < 3) {
            repetitions = 0;
            interval = 1;
        } else {
            // Successful recall - update interval based on repetitions
            if (repetitions === 0) {
                interval = 1;
            } else if (repetitions === 1) {
                interval = 6;
            } else {
                // After 2+ correct: interval * easeFactor
                interval = Math.round(interval * easeFactor);
            }
            repetitions += 1;
        }

        // Update ease factor using SM-2 formula
        // EF' = EF + (0.1 - (5-q) * (0.08 + (5-q) * 0.02))
        easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

        // Minimum ease factor is 1.3
        if (easeFactor < 1.3) {
            easeFactor = 1.3;
        }

        // Cap interval at 365 days (can be adjusted)
        if (interval > 365) {
            interval = 365;
        }

        // Calculate next review date
        const now = new Date();
        const nextReviewDate = new Date(now);
        nextReviewDate.setDate(now.getDate() + interval);

        return {
            ...card,
            easeFactor: Math.round(easeFactor * 100) / 100, // Round to 2 decimals
            interval,
            repetitions,
            nextReviewDate: nextReviewDate.toISOString(),
            lastReviewDate: now.toISOString(),
            reviewCount: (card.reviewCount || 0) + 1,
            correctCount: quality >= 3 ? (card.correctCount || 0) + 1 : (card.correctCount || 0)
        };
    }

    /**
     * Get cards due for review (nextReviewDate <= now)
     * @param {Array} allCards - All flashcards
     * @returns {Array} Cards due for review, sorted by priority
     */
    static getCardsForReview(allCards) {
        const now = new Date();

        const dueCards = allCards.filter(card => {
            if (!card.nextReviewDate) return true; // New cards always due
            const reviewDate = new Date(card.nextReviewDate);
            return reviewDate <= now;
        });

        // Sort by priority: overdue cards first, then by ease (harder cards first)
        return dueCards.sort((a, b) => {
            // First, prioritize overdue cards
            const aOverdue = a.nextReviewDate ? (now - new Date(a.nextReviewDate)) : Infinity;
            const bOverdue = b.nextReviewDate ? (now - new Date(b.nextReviewDate)) : Infinity;

            if (aOverdue !== bOverdue) {
                return bOverdue - aOverdue; // More overdue first
            }

            // Then by ease factor (lower = harder, review first)
            return (a.easeFactor || 2.5) - (b.easeFactor || 2.5);
        });
    }

    /**
     * Get study statistics for a user's flashcards
     * @param {Array} cards - User's flashcards
     * @returns {Object} Statistics summary
     */
    static getStudyStats(cards) {
        const now = new Date();

        const stats = {
            totalCards: cards.length,
            dueToday: 0,
            reviewedToday: 0,
            masteredCards: 0, // interval > 21 days
            learningCards: 0, // interval <= 21 days
            newCards: 0, // never reviewed
            averageEaseFactor: 0,
            totalReviews: 0,
            accuracy: 0
        };

        let easeSum = 0;
        let reviewSum = 0;
        let correctSum = 0;
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        cards.forEach(card => {
            // Count due cards
            if (!card.nextReviewDate || new Date(card.nextReviewDate) <= now) {
                stats.dueToday++;
            }

            // Count today's reviews
            if (card.lastReviewDate && new Date(card.lastReviewDate) >= todayStart) {
                stats.reviewedToday++;
            }

            // Categorize by mastery
            if (!card.reviewCount || card.reviewCount === 0) {
                stats.newCards++;
            } else if ((card.interval || 0) > 21) {
                stats.masteredCards++;
            } else {
                stats.learningCards++;
            }

            // Sum for averages
            easeSum += (card.easeFactor || 2.5);
            reviewSum += (card.reviewCount || 0);
            correctSum += (card.correctCount || 0);
        });

        if (cards.length > 0) {
            stats.averageEaseFactor = Math.round((easeSum / cards.length) * 100) / 100;
        }

        stats.totalReviews = reviewSum;
        stats.accuracy = reviewSum > 0 ? Math.round((correctSum / reviewSum) * 100) : 0;

        return stats;
    }

    /**
     * Get human-readable interval text
     * @param {number} interval - Days until review
     * @returns {string} Human readable text
     */
    static getIntervalText(interval) {
        if (interval < 1) return 'Today';
        if (interval === 1) return '1 day';
        if (interval < 7) return `${interval} days`;
        if (interval < 30) return `${Math.round(interval / 7)} week(s)`;
        if (interval < 365) return `${Math.round(interval / 30)} month(s)`;
        return `${Math.round(interval / 365)} year(s)`;
    }
}

module.exports = SpacedRepetitionService;
