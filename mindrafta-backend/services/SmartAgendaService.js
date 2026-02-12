const SynergisticAICore = require('./SynergisticAICore');
const Note = require('../models/Note');
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const History = require('../models/History');
const Gamification = require('../models/Gamification');

/**
 * SmartAgendaService - AI-powered daily study suggestions
 * Analyzes user's notes, deadlines, and learning patterns to suggest what to study
 */
class SmartAgendaService {

    /**
     * Generate personalized study agenda for a user
     * @param {string} userId - The user's ID
     * @param {object} userContext - User's academic context (course, college, etc.)
     * @returns {Promise<object>} - Daily agenda with suggestions
     */
    async generateDailyAgenda(userId, userContext = {}) {
        const { course = 'General', college = 'Unknown', learningStyle } = userContext;

        // 1. Gather user data asynchronously
        const [noteCount, flashcards, quizzes, gamification] = await Promise.all([
            Note.countDocuments({ userId }),
            Flashcard.find({ userId }).lean(),
            Quiz.find({ userId }).lean(),
            Gamification.findOne({ userId }).lean()
        ]);

        // Get recent notes for suggestions
        const recentNotes = await Note.find({ userId })
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        // 3. Get streak from Gamification model (preferred) or History calculation fallback
        let streak = gamification ? gamification.currentStreak : 0;

        // 4. Generate AI-powered suggestions with spaced repetition awareness
        const suggestions = await this._generateSuggestions(recentNotes, userContext, streak, flashcards, quizzes);

        // 5. Create Daily Byte (micro-learning)
        const dailyByte = await this._generateDailyByte(recentNotes, userContext);

        return {
            success: true,
            data: {
                greeting: this._getTimeGreeting(),
                streak: streak,
                todaysFocus: suggestions.focus,
                suggestions: suggestions.items,
                dailyByte: dailyByte,
                stats: {
                    totalNotes: noteCount,
                    totalFlashcards: flashcards.length,
                    totalQuizzes: quizzes.length
                }
            }
        };
    }

    /**
     * Generate AI-powered study suggestions with spaced repetition awareness
     */
    async _generateSuggestions(recentNotes, userContext, streak, flashcards = [], quizzes = []) {
        const { course } = userContext;

        // If no notes, return default suggestions
        if (!recentNotes || recentNotes.length === 0) {
            return {
                focus: "Get started with your first upload!",
                items: [
                    { icon: "📁", action: "Upload your first document", priority: "high", link: "/upload" },
                    { icon: "🎤", action: "Record a lecture", priority: "medium", link: "/audio-notes" },
                    { icon: "🤖", action: "Explore AI Studio", priority: "low", link: "/ai-studio" }
                ]
            };
        }

        // Count due flashcards (nextReview <= today)
        const now = new Date();
        const dueFlashcards = flashcards.filter(card => {
            if (!card.nextReviewDate) return true; // New cards are due
            return new Date(card.nextReviewDate) <= now;
        }).length;

        // Extract topics from recent notes
        const topics = recentNotes.map(n => n.subject || n.title).filter(Boolean).join(', ');
        const mainTopic = topics.split(',')[0]?.trim() || 'your recent topics';

        // AI-generated focus message
        let focusMessage;
        if (dueFlashcards > 5) {
            focusMessage = `📚 You have ${dueFlashcards} flashcards due! Let's strengthen your memory today.`;
        } else if (streak > 7) {
            focusMessage = `🔥 Amazing ${streak}-day streak! You're building powerful study habits with ${course || 'your studies'}!`;
        } else if (streak > 3) {
            focusMessage = `🔥 ${streak}-day streak! Keep the momentum going with ${course || mainTopic}!`;
        } else {
            focusMessage = `Let's dive into ${mainTopic} today. Small consistent steps lead to big results!`;
        }

        const items = [];

        // 1. Priority based on due flashcards
        if (dueFlashcards > 0) {
            items.push({
                icon: "🎯",
                action: `Review ${dueFlashcards} due flashcard${dueFlashcards > 1 ? 's' : ''} for spaced repetition`,
                priority: dueFlashcards > 5 ? "high" : "medium",
                link: "/flashcards"
            });
        }

        // 2. Recent notes review
        if (recentNotes[0]) {
            let noteTitle = recentNotes[0].title || 'Recent topic';

            // Format title: Remove extension, replace underscores with spaces
            noteTitle = noteTitle.replace(/\.[^/.]+$/, ""); // Remove extension
            noteTitle = noteTitle.replace(/_/g, " "); // Replace underscores

            // Capitalize first letter of each word if it looks like a filename
            if (noteTitle.includes(' ')) {
                noteTitle = noteTitle.split(' ').map(word =>
                    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                ).join(' ');
            } else {
                noteTitle = noteTitle.charAt(0).toUpperCase() + noteTitle.slice(1);
            }

            items.push({
                icon: "📚",
                action: `Smart study "${noteTitle}"`,
                priority: dueFlashcards > 5 ? "medium" : "high",
                link: `/notes/${recentNotes[0].id}`
            });
        }

        // 3. Quiz suggestion if they have quizzes
        if (quizzes.length > 0) {
            items.push({
                icon: "📝",
                action: "Test your knowledge with a quiz",
                priority: "medium",
                link: "/quizzes"
            });
        } else {
            items.push({
                icon: "🧠",
                action: "Generate a concept map to visualize connections",
                priority: "low",
                link: "/concept-maps"
            });
        }

        // 4. Streak-specific celebration
        if (streak >= 7) {
            items.push({
                icon: "🏆",
                action: "You're on fire! Share your progress with friends",
                priority: "low",
                link: "/friends"
            });
        }

        return { focus: focusMessage, items: items.slice(0, 4) }; // Max 4 suggestions
    }

    /**
     * Generate a Daily Byte - one micro-learning concept using AI
     */
    async _generateDailyByte(recentNotes, userContext) {
        if (!recentNotes || recentNotes.length === 0) {
            return {
                title: "💡 Did you know?",
                content: "Upload your first document to get personalized Daily Bytes!",
                source: null
            };
        }

        // Pick a random recent note for the daily byte source
        const sourceNote = recentNotes[Math.floor(Math.random() * recentNotes.length)];
        const noteContent = sourceNote.content || sourceNote.extractedText || sourceNote.title;
        const noteTitle = sourceNote.title || 'Your Notes';
        const noteSubject = sourceNote.subject || userContext.course || 'General';

        try {
            // Use AI to generate a bite-sized learning nugget
            const prompt = `Based on this study material about "${noteTitle}" (${noteSubject}):

"${noteContent.substring(0, 1500)}"

Generate a SHORT, engaging "Daily Byte" micro-learning nugget. This should be:
1. One key concept or interesting fact (2-3 sentences max)
2. Easy to understand and memorable
3. Practical or interesting enough to motivate studying

Return ONLY the content, nothing else. Be direct and educational.`;

            const aiResponse = await SynergisticAICore.processDualPrompts(prompt, {
                course: noteSubject,
                responseType: 'concise'
            });

            // Extract the content from AI response
            let byteContent = aiResponse?.pedagogical || aiResponse?.analytical || '';
            if (byteContent.length > 300) {
                byteContent = byteContent.substring(0, 297) + '...';
            }

            if (byteContent && byteContent.length > 20) {
                return {
                    title: `💡 Quick Byte: ${noteSubject}`,
                    content: byteContent,
                    source: sourceNote.id
                };
            }
        } catch (error) {
            console.error('AI Daily Byte generation failed:', error.message);
        }

        // Fallback to template-based Daily Byte
        return {
            title: `💡 Quick Byte: ${noteSubject}`,
            content: `From your notes on "${noteTitle}": Review the key concepts and try explaining them in your own words. Teaching what you learn is one of the best ways to retain information!`,
            source: sourceNote.id
        };
    }

    _getTimeGreeting() {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    }
}

module.exports = new SmartAgendaService();
