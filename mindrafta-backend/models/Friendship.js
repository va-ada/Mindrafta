const mongoose = require('mongoose');

const FriendshipSchema = new mongoose.Schema({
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
    friendId: {
        type: String,
        required: true,
        index: true
    },
    status: {
        type: String,
        default: 'accepted'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Compound index to ensure uniqueness of pairs (if needed, though id handles row uniqueness)
FriendshipSchema.index({ userId: 1, friendId: 1 });

module.exports = mongoose.model('Friendship', FriendshipSchema);
