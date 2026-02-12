const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
    id: {
        type: String,
        unique: true
        // We keep 'id' for compatibility with existing UUIDs from lowdb
        // Mongo uses _id by default, but we'll index this custom id for queries
    },
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    course: {
        type: String
    },
    college: {
        type: String
    },
    university: {
        type: String
    },
    learningStyle: {
        type: String,
        default: 'visual'
    },
    timezone: {
        type: String,
        default: 'UTC'
    },
    lastLogin: {
        type: Date,
        default: Date.now
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Match password method
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Index for faster lookups
UserSchema.index({ id: 1 });
UserSchema.index({ email: 1 });

module.exports = mongoose.model('User', UserSchema);
