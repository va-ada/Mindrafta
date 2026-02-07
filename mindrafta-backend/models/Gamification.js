const mongoose = require('mongoose');

const GamificationSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    currentStreak: {
        type: Number,
        default: 0
    },
    longestStreak: {
        type: Number,
        default: 0
    },
    totalXP: {
        type: Number,
        default: 0
    },
    lastActivityDate: {
        type: String // Format YYYY-MM-DD for easy comparison
    },
    activities: [{
        type: { type: String }, // view_note, complete_quiz, etc.
        xp: Number,
        timestamp: Date
    }],
    badges: [{
        id: String,
        name: String,
        description: String,
        earnedAt: Date
    }]
});

module.exports = mongoose.model('Gamification', GamificationSchema);
