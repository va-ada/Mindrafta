const mongoose = require('mongoose');

const HistorySchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true
    },
    userId: {
        type: String,
        required: true,
        index: true
    },
    action: {
        type: String, // e.g., 'upload_note', 'create_quiz'
        required: true
    },
    details: {
        type: String
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

HistorySchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('History', HistorySchema);
