const mongoose = require('mongoose');

const SharedNoteSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true,
        required: true
    },
    noteId: {
        type: String,
        required: true,
        index: true
    },
    sharedBy: {
        type: String,
        required: true
    },
    shareType: {
        type: String,
        enum: ['friends', 'classroom', 'public'],
        default: 'friends'
    },
    shareWith: [{
        type: String // UserIds or ClassroomIds ? Logic implies userIds for friends
    }],
    permissions: [{
        type: String // 'view', 'edit', etc.
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

SharedNoteSchema.index({ noteId: 1 });
SharedNoteSchema.index({ sharedBy: 1 });

module.exports = mongoose.model('SharedNote', SharedNoteSchema);
