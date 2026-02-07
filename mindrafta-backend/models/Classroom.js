const mongoose = require('mongoose');

const ClassroomSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    subject: {
        type: String
    },
    createdBy: {
        type: String, // UserId
        required: true
    },
    members: [{
        type: String // Array of UserIds
    }],
    isPrivate: {
        type: Boolean,
        default: false
    },
    inviteCode: {
        type: String,
        unique: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

ClassroomSchema.index({ createdBy: 1 });
ClassroomSchema.index({ inviteCode: 1 });

module.exports = mongoose.model('Classroom', ClassroomSchema);
