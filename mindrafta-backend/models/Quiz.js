const mongoose = require('mongoose');

const QuizSchema = new mongoose.Schema({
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
    title: {
        type: String,
        required: true
    },
    subject: {
        type: String
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    questionsCount: {
        type: Number
    },
    questions: [{
        id: String,
        type: { type: String }, // definition, application, etc.
        tier: String, // basics, optional, rare
        question: String,
        options: [String],
        correctAnswer: Number, // Index of correct option
        explanation: String,
        difficulty: String
    }],
    tierDistribution: {
        basics: Number,
        optional: Number,
        rare: Number
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Quiz', QuizSchema);
