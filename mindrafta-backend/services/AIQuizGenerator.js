/**
 * AIQuizGenerator — thin facade that delegates to AIDispatcher. Kept as a
 * named import path for routes/study.js so callers don't need to know about
 * tier selection.
 */

class AIQuizGenerator {

    static async generateQuiz(content, questionCount = 5, userContext = {}) {
        const AIDispatcher = require('./AIDispatcher');
        return AIDispatcher.generateQuiz(content, questionCount, userContext);
    }

    static async generateFlashcards(content, count = 10, userContext = {}) {
        const AIDispatcher = require('./AIDispatcher');
        const { cards } = await AIDispatcher.generateFlashcards(content, count, userContext);
        return cards;
    }
}

module.exports = AIQuizGenerator;
