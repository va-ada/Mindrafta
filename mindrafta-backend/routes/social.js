const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/authMiddleware');
const { cacheMiddleware, cacheKeys, cacheTTL } = require('../middleware/cacheMiddleware');
const { invalidateCache } = require('../config/redis');

const User = require('../models/User');
const Friendship = require('../models/Friendship');
const FriendRequest = require('../models/FriendRequest');
const Classroom = require('../models/Classroom');
const SharedNote = require('../models/SharedNote');
const Note = require('../models/Note');

// @route   GET /api/social/friends
router.get('/friends', authMiddleware, cacheMiddleware(cacheKeys.friendsList, cacheTTL.long), async (req, res) => {
  try {
    const friendships = await Friendship.find({
      $or: [
        { userId: req.user.id },
        { friendId: req.user.id }
      ]
    });

    // Populate friend data
    // Would be better with .populate() but our schema references 'id' (UUID) not '_id' (ObjectID) usually?
    // Mongoose populate works on ObjectIds.
    // Since we used UUIDs in string fields 'userId'/'friendId', we can't use populate easily unless we set refs.
    // For now, let's fetch manually or use aggregation. Manual is safer for migration.

    const friendIds = friendships.map(f =>
      f.userId === req.user.id ? f.friendId : f.userId
    );

    const friendsData = await User.find({ id: { $in: friendIds } }).select('-password -_id -__v');

    // Combine with friendship metadata
    const friends = friendships.map(f => {
      const friendId = f.userId === req.user.id ? f.friendId : f.userId;
      const friend = friendsData.find(u => u.id === friendId);
      if (!friend) return null;
      return {
        friendshipId: f.id,
        ...friend.toObject(),
        friendshipDate: f.createdAt
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: friends,
      count: friends.length
    });
  } catch (err) {
    console.error('Error fetching friends:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   POST /api/social/friends/request
router.post('/friends/request', authMiddleware, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, msg: 'Email is required' });
    }

    // Find the user to befriend
    const targetUser = await User.findOne({ email: email.toLowerCase() });
    if (!targetUser) {
      return res.status(404).json({ success: false, msg: 'User not found' });
    }

    if (targetUser.id === req.user.id) {
      return res.status(400).json({ success: false, msg: 'Cannot send friend request to yourself' });
    }

    // Check if already friends
    const existingFriendship = await Friendship.findOne({
      $or: [
        { userId: req.user.id, friendId: targetUser.id },
        { userId: targetUser.id, friendId: req.user.id }
      ]
    });

    if (existingFriendship) {
      return res.status(400).json({ success: false, msg: 'Already friends with this user' });
    }

    // Check if request already exists
    const existingRequest = await FriendRequest.findOne({
      fromUserId: req.user.id,
      toUserId: targetUser.id,
      status: 'pending'
    });

    if (existingRequest) {
      return res.status(400).json({ success: false, msg: 'Friend request already sent' });
    }

    // Create friend request
    const friendRequest = new FriendRequest({
      id: uuidv4(),
      fromUserId: req.user.id,
      toUserId: targetUser.id,
      status: 'pending',
      createdAt: new Date().toISOString()
    });

    await friendRequest.save();

    res.json({
      success: true,
      msg: 'Friend request sent successfully'
    });
  } catch (err) {
    console.error('Error sending friend request:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   GET /api/social/friends/requests
router.get('/friends/requests', authMiddleware, async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      toUserId: req.user.id,
      status: 'pending'
    });

    const fromUserIds = requests.map(r => r.fromUserId);
    const fromUsers = await User.find({ id: { $in: fromUserIds } }).select('-password');

    const incomingRequests = requests.map(r => {
      const fromUser = fromUsers.find(u => u.id === r.fromUserId);
      if (!fromUser) return null;
      return {
        requestId: r.id,
        from: { ...fromUser.toObject(), _id: undefined, __v: undefined },
        createdAt: r.createdAt
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: incomingRequests,
      count: incomingRequests.length
    });
  } catch (err) {
    console.error('Error fetching friend requests:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   POST /api/social/friends/requests/:id/respond
router.post('/friends/requests/:id/respond', authMiddleware, async (req, res) => {
  try {
    const { action } = req.body; // 'accept' or 'decline'

    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({ success: false, msg: 'Invalid action' });
    }

    const request = await FriendRequest.findOne({
      id: req.params.id,
      toUserId: req.user.id,
      status: 'pending'
    });

    if (!request) {
      return res.status(404).json({ success: false, msg: 'Friend request not found' });
    }

    // Update request status
    request.status = action === 'accept' ? 'accepted' : 'declined';
    request.respondedAt = new Date().toISOString();
    await request.save();

    // If accepted, create friendship
    if (action === 'accept') {
      const friendship = new Friendship({
        id: uuidv4(),
        userId: request.fromUserId,
        friendId: req.user.id,
        createdAt: new Date().toISOString()
      });
      await friendship.save();
    }

    res.json({
      success: true,
      msg: `Friend request ${action}ed successfully`
    });

    // Invalidate friends cache for both users
    if (action === 'accept') {
      await invalidateCache(`user:${req.user.id}:friends`);
      await invalidateCache(`user:${request.fromUserId}:friends`);
    }
  } catch (err) {
    console.error('Error responding to friend request:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   GET /api/social/classrooms
router.get('/classrooms', authMiddleware, async (req, res) => {
  try {
    // Get classrooms where user is a member
    const userClassrooms = await Classroom.find({
      $or: [
        { createdBy: req.user.id },
        { members: req.user.id }
      ]
    }).select('-_id -__v');

    res.json({
      success: true,
      data: userClassrooms,
      count: userClassrooms.length
    });
  } catch (err) {
    console.error('Error fetching classrooms:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   POST /api/social/classrooms
router.post('/classrooms', authMiddleware, async (req, res) => {
  try {
    const { name, description, subject, isPrivate = false } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, msg: 'Classroom name is required' });
    }

    const classroom = new Classroom({
      id: uuidv4(),
      name: name.trim(),
      description: description?.trim() || '',
      subject: subject?.trim() || '',
      createdBy: req.user.id,
      members: [req.user.id], // Creator is automatically a member
      isPrivate: isPrivate,
      inviteCode: Math.random().toString(36).substring(2, 10).toUpperCase(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    await classroom.save();

    const clsObj = classroom.toObject();
    delete clsObj._id;
    delete clsObj.__v;

    res.status(201).json({
      success: true,
      data: clsObj,
      msg: 'Classroom created successfully'
    });
  } catch (err) {
    console.error('Error creating classroom:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   POST /api/social/classrooms/join
router.post('/classrooms/join', authMiddleware, async (req, res) => {
  try {
    const { inviteCode } = req.body;

    if (!inviteCode) {
      return res.status(400).json({ success: false, msg: 'Invite code is required' });
    }

    const classroom = await Classroom.findOne({ inviteCode: inviteCode.toUpperCase() });

    if (!classroom) {
      return res.status(404).json({ success: false, msg: 'Invalid invite code' });
    }

    // Check if already a member
    if (classroom.members.includes(req.user.id)) {
      return res.status(400).json({ success: false, msg: 'Already a member of this classroom' });
    }

    // Add user to classroom
    classroom.members.push(req.user.id);
    classroom.updatedAt = new Date().toISOString();
    await classroom.save();

    const clsObj = classroom.toObject();
    delete clsObj._id;
    delete clsObj.__v;

    res.json({
      success: true,
      data: clsObj,
      msg: 'Successfully joined classroom'
    });
  } catch (err) {
    console.error('Error joining classroom:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   POST /api/social/notes/share
router.post('/notes/share', authMiddleware, async (req, res) => {
  try {
    const { noteId, shareWith, shareType } = req.body; // shareWith: [userIds], shareType: 'friends'|'classroom'

    if (!noteId) {
      return res.status(400).json({ success: false, msg: 'Note ID is required' });
    }

    // Verify note belongs to user
    const note = await Note.findOne({ id: noteId, userId: req.user.id });
    if (!note) {
      return res.status(404).json({ success: false, msg: 'Note not found' });
    }

    const sharedNote = new SharedNote({
      id: uuidv4(),
      noteId: noteId,
      sharedBy: req.user.id,
      shareWith: shareWith || [],
      shareType: shareType || 'friends',
      permissions: ['view'], // Can be extended: ['view', 'comment', 'edit']
      createdAt: new Date().toISOString()
    });

    await sharedNote.save();

    res.json({
      success: true,
      msg: 'Note shared successfully'
    });
  } catch (err) {
    console.error('Error sharing note:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

// @route   GET /api/social/notes/shared
router.get('/notes/shared', authMiddleware, async (req, res) => {
  try {
    // Get notes shared with current user
    const sharedWithMe = await SharedNote.find({
      $or: [
        { shareWith: req.user.id },
        { shareType: 'public' }
      ]
    });

    // Populate note and user data manually
    // Optimization: fetch all notes and users in one go
    const noteIds = sharedWithMe.map(s => s.noteId);
    const sharerIds = sharedWithMe.map(s => s.sharedBy);

    const notes = await Note.find({ id: { $in: noteIds } });
    const sharers = await User.find({ id: { $in: sharerIds } }).select('-password');

    const result = sharedWithMe.map(share => {
      const note = notes.find(n => n.id === share.noteId);
      const sharedBy = sharers.find(u => u.id === share.sharedBy);

      if (!note || !sharedBy) return null;

      return {
        shareId: share.id,
        note: {
          id: note.id,
          title: note.title,
          subject: note.subject,
          processedContent: note.content, // 'content' field in Mongo, was processedContent in some contexts?
          createdAt: note.createdAt
        },
        sharedBy: { ...sharedBy.toObject(), _id: undefined, __v: undefined },
        sharedAt: share.createdAt,
        permissions: share.permissions
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: result,
      count: result.length
    });
  } catch (err) {
    console.error('Error fetching shared notes:', err);
    res.status(500).json({ success: false, msg: 'Server Error' });
  }
});

module.exports = router;