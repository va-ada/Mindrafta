const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load env vars
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Load models
const User = require('../models/User');
const Note = require('../models/Note');
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const Gamification = require('../models/Gamification');
const Classroom = require('../models/Classroom');
const FriendRequest = require('../models/FriendRequest');
const Friendship = require('../models/Friendship');
const SharedNote = require('../models/SharedNote');

// Helper to clean IDs (remove any inconsistent types if necessary)
const clean = (data) => data;

const migrate = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mindrafta');
        console.log('MongoDB Connected for Migration');

        // Read lowdb file
        const dbPath = path.join(__dirname, '..', 'db.json');
        if (!fs.existsSync(dbPath)) {
            console.error('db.json not found!');
            process.exit(1);
        }

        const rawData = fs.readFileSync(dbPath, 'utf-8');
        const db = JSON.parse(rawData);

        // Clear existing collections (Optional: make this configurable)
        // await mongoose.connection.db.dropDatabase();
        // console.log('Cleared existing database');

        // 1. Migrate Users
        if (db.users && db.users.length > 0) {
            console.log(`Migrating ${db.users.length} users...`);
            for (const user of db.users) {
                // Upsert to avoid duplicates if running multiple times
                await User.findOneAndUpdate({ id: user.id }, user, { upsert: true, new: true });
            }
        }

        // 2. Migrate Notes
        if (db.notes && db.notes.length > 0) {
            console.log(`Migrating ${db.notes.length} notes...`);
            for (const note of db.notes) {
                await Note.findOneAndUpdate({ id: note.id }, note, { upsert: true, new: true });
            }
        }

        // 3. Migrate Flashcards
        if (db.flashcards && db.flashcards.length > 0) {
            console.log(`Migrating ${db.flashcards.length} flashcards...`);
            for (const card of db.flashcards) {
                await Flashcard.findOneAndUpdate({ id: card.id }, card, { upsert: true, new: true });
            }
        }

        // 4. Migrate Quizzes
        if (db.quizzes && db.quizzes.length > 0) {
            console.log(`Migrating ${db.quizzes.length} quizzes...`);
            for (const quiz of db.quizzes) {
                await Quiz.findOneAndUpdate({ id: quiz.id }, quiz, { upsert: true, new: true });
            }
        }

        // 5. Migrate Classrooms
        if (db.classrooms && db.classrooms.length > 0) {
            console.log(`Migrating ${db.classrooms.length} classrooms...`);
            for (const classroom of db.classrooms) {
                await Classroom.findOneAndUpdate({ id: classroom.id }, classroom, { upsert: true, new: true });
            }
        }

        // 6. Migrate Friend Requests
        // Current db.json structure: "friendRequests": [ { id, fromUserId, toUserId, status, ... } ]
        // Assuming backend logic used to put them there directly
        if (db.friendRequests && db.friendRequests.length > 0) {
            console.log(`Migrating ${db.friendRequests.length} friend requests...`);
            for (const req of db.friendRequests) {
                await FriendRequest.findOneAndUpdate({ id: req.id }, req, { upsert: true, new: true });
            }
        }

        // 7. Migrate Friendships from 'friends' array
        // db.json 'friends' array usually contains { id, userId, friendId }
        if (db.friends && db.friends.length > 0) {
            console.log(`Migrating ${db.friends.length} friendships...`);
            for (const friend of db.friends) {
                const friendshipData = {
                    id: friend.id,
                    userId: friend.userId,
                    friendId: friend.friendId,
                    status: 'accepted',
                    createdAt: friend.createdAt || new Date()
                };
                await Friendship.findOneAndUpdate({ id: friend.id }, friendshipData, { upsert: true, new: true });
            }
        }

        // 8. Migrate Shared Notes
        if (db.sharedNotes && db.sharedNotes.length > 0) {
            console.log(`Migrating ${db.sharedNotes.length} shared notes...`);
            for (const share of db.sharedNotes) {
                await SharedNote.findOneAndUpdate({ id: share.id }, share, { upsert: true, new: true });
            }
        }

        // 9. Migrate Gamification (from 'gamification' array)
        if (db.gamification && db.gamification.length > 0) {
            console.log(`Migrating ${db.gamification.length} gamification records...`);
            for (const gam of db.gamification) {
                // Gamification model uses userId as unique key in schema, but typical Mongo uses _id.
                // We defined custom schema with userId.
                await Gamification.findOneAndUpdate({ userId: gam.userId }, gam, { upsert: true, new: true });
            }
        }

        console.log('Migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

migrate();
