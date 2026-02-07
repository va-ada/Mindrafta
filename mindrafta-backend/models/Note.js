const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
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
        type: String,
        default: 'General'
    },
    description: {
        type: String
    },
    filePath: {
        type: String
    },
    originalName: {
        type: String
    },
    fileSize: {
        type: Number
    },
    mimetype: {
        type: String
    },
    // Cloud storage fields
    fileUrl: {
        type: String  // Cloudinary secure URL
    },
    cloudinaryId: {
        type: String  // Cloudinary public ID for deletion
    },
    cloudinaryResourceType: {
        type: String  // 'image', 'video', or 'raw'
    },
    type: {
        type: String // pdf, audio, image, etc.
    },
    extractedText: {
        type: String
    },
    textPreview: {
        type: String
    },
    content: {
        type: String
    },
    processingStatus: {
        type: String,
        default: 'pending' // uploaded, transcribed, processed
    },
    aiProcessed: {
        type: Boolean,
        default: false
    },
    aiData: {
        type: Object // Flexible structure for AI analysis results
    },
    transcriptMetadata: {
        language: String,
        duration: Number,
        isMock: Boolean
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

NoteSchema.index({ userId: 1, subject: 1 });
NoteSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Note', NoteSchema);
