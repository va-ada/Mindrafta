const mongoose = require('mongoose');

const FriendRequestSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        required: true
    },
    fromUserId: {
        type: String,
        required: true,
        index: true
    },
    toUserId: {
        type: String,
        required: true,
        index: true
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'declined'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    respondedAt: {
        type: Date
    }
});

FriendRequestSchema.index({ fromUserId: 1, toUserId: 1 });

module.exports = mongoose.model('FriendRequest', FriendRequestSchema);
