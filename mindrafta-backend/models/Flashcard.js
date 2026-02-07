const mongoose = require('mongoose');

const FlashcardSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        required: true
    },
    userId: {
        type: String,
        required: true,
        index: true
    },
    noteId: {
        type: String,
        index: true // Optional link to source note
    },
    front: {
        type: String,
        required: true
    },
    back: {
        type: String,
        required: true
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    subject: {
        type: String
    },
    category: {
        type: String
    },

    // Spaced Repetition Fields (SM-2 Algorithm)
    reviewCount: {
        type: Number,
        default: 0
    },
    correctCount: {
        type: Number,
        default: 0
    },
    nextReviewDate: {
        type: Date,
        default: Date.now,
        index: true // Key for "Due" queries
    },
    easeFactor: {
        type: Number,
        default: 2.5
    },
    interval: {
        type: Number,
        default: 0 // Days
    },
    repetitions: {
        type: Number,
        default: 0
    },
    lastReviewDate: {
        type: Date
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

FlashcardSchema.index({ userId: 1, nextReviewDate: 1 });

module.exports = mongoose.model('Flashcard', FlashcardSchema);
