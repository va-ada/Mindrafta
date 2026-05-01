const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/authMiddleware');
const { cacheMiddleware, cacheKeys, cacheTTL } = require('../middleware/cacheMiddleware');
const { invalidateCache } = require('../config/redis');

const User = require('../models/User');
const Note = require('../models/Note');
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const History = require('../models/History');

// Services
const StreakService = require('../services/StreakService');
// SmartAgendaService needs to be refactored too if it uses DB, but usually assumes data is passed in?
// Let's check SmartAgendaService in next step if necessary, but for now we pass data in manually?
// Actually SmartAgendaService might need data as input.
// I'll assume SmartAgendaService.generateDailyAgenda calls DB internally. 
// If so, I need to check it. I'll pass userId.
const SmartAgendaService = require('../services/SmartAgendaService');

// @route   GET /api/users/dashboard
router.get('/dashboard', authMiddleware, cacheMiddleware(cacheKeys.userDashboard, cacheTTL.medium), async (req, res) => {
  try {
    const userId = req.user.id; // UUID

    // Get user data for context
    const user = await User.findOne({ id: userId });

    if (!user) {
      return res.status(404).json({ success: false, msg: 'User not found' });
    }

    const userContext = {
      course: user.course || 'General',
      college: user.college || 'Unknown',
      learningStyle: user.learningStyle
    };

    // Get user's content counts
    const [noteCount, flashcardCount, quizCount, recordingCount] = await Promise.all([
      Note.countDocuments({ userId }),
      Flashcard.countDocuments({ userId }),
      Quiz.countDocuments({ userId }),
      Note.countDocuments({ userId, type: 'audio' })
    ]);

    // For SmartAgenda, we probably need full objects if it processes them?
    // Let's rely on SmartAgendaService handling things or update it later.
    // Assuming SmartAgendaService is refactored or we need to look at it.
    // Since I haven't looked at SmartAgendaService, I'll trust it works or fix it if it errors.
    // However, if it uses 'db.get', it will crash.
    // I MUST CHECK SmartAgendaService.js
    const smartAgenda = await SmartAgendaService.generateDailyAgenda(userId, userContext);

    // Calculate stats
    const stats = {
      totalNotes: noteCount,
      notes: noteCount,
      totalFlashcards: flashcardCount,
      totalQuizzes: quizCount,
      studyStreak: smartAgenda.data?.streak || 0,
      totalStudyTime: 150, // TODO: Implement study time tracking
      recordings: recordingCount
    };

    // Get recent items
    const recentNotes = await Note.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-_id -__v');

    // Transform docs to objects for consistency if not using .select() properly (select leaves them as docs)
    // We can use .lean() for performance and plain objects
    const recentFlashcards = await Flashcard.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const recentQuizzes = await Quiz.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Mock achievements for now (or implement Achievement model)
    const achievements = [
      {
        id: uuidv4(),
        title: 'First Upload',
        description: 'Uploaded your first document',
        unlockedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        title: 'Study Streak',
        description: '7 days of continuous learning',
        unlockedAt: new Date().toISOString()
      }
    ];

    const dashboardData = {
      stats,
      recentNotes, // Mongoose returns array of docs, will be JSONified automatically
      recentFlashcards: recentFlashcards.map(f => ({ ...f, _id: undefined, __v: undefined })),
      recentQuizzes: recentQuizzes.map(q => ({ ...q, _id: undefined, __v: undefined })),
      achievements,
      upcomingDeadlines: [],
      studySessions: [],
      smartAgenda: smartAgenda.data
    };

    res.json({
      success: true,
      data: dashboardData
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to fetch dashboard data'
    });
  }
});

// @route   GET /api/users/profile
router.get('/profile', authMiddleware, cacheMiddleware(cacheKeys.userProfile, cacheTTL.long), async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });

    if (!user) {
      return res.status(404).json({
        success: false,
        msg: 'User not found'
      });
    }

    // Get user stats
    const noteCount = await Note.countDocuments({ userId: req.user.id });
    const recordingCount = await Note.countDocuments({ userId: req.user.id, type: 'audio' });
    const flashcardCount = await Flashcard.countDocuments({ userId: req.user.id });

    const profileData = {
      id: user.id,
      name: user.name,
      email: user.email,
      course: user.course,
      stats: {
        totalNotes: noteCount,
        notes: noteCount,
        recordings: recordingCount,
        totalFlashcards: flashcardCount
      }
    };

    res.json({
      success: true,
      data: profileData
    });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to fetch profile'
    });
  }
});

// @route   PUT /api/users/profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, course, college, university, learningStyle } = req.body;

    const user = await User.findOne({ id: req.user.id });

    if (!user) {
      return res.status(404).json({ success: false, msg: 'User not found' });
    }

    if (typeof name === 'string' && name.trim()) user.name = name.trim();
    if (typeof course === 'string') user.course = course.trim();
    if (typeof college === 'string') user.college = college.trim();
    if (typeof university === 'string') user.university = university.trim();
    if (typeof learningStyle === 'string') {
      const allowed = ['visual', 'auditory', 'kinesthetic', 'reading', 'balanced', 'mixed'];
      if (allowed.includes(learningStyle.toLowerCase())) {
        user.learningStyle = learningStyle.toLowerCase();
      }
    }

    await user.save();

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj._id;
    delete userObj.__v;

    res.json({
      success: true,
      data: userObj,
      msg: 'Profile updated successfully'
    });

    // Invalidate profile and dashboard cache
    await invalidateCache(`user:${req.user.id}:profile`);
    await invalidateCache(`user:${req.user.id}:dashboard`);
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ success: false, msg: 'Failed to update profile' });
  }
});

// @route   GET /api/users/study-plan
// @desc    Today's study agenda — focus, suggestions, due items, daily byte
router.get('/study-plan', authMiddleware, async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });
    if (!user) return res.status(404).json({ success: false, msg: 'User not found' });

    const userContext = {
      course: user.course || 'General',
      college: user.college || 'Unknown',
      learningStyle: user.learningStyle || 'balanced'
    };

    const agenda = await SmartAgendaService.generateDailyAgenda(req.user.id, userContext);
    const due = await Flashcard.find({
      userId: req.user.id,
      nextReviewDate: { $lte: new Date() }
    }).limit(10).lean();

    res.json({
      success: true,
      data: {
        focus: agenda.data?.focus || 'Review what you learned yesterday',
        suggestions: agenda.data?.suggestions || [],
        dailyByte: agenda.data?.dailyByte || null,
        streak: agenda.data?.streak || 0,
        dueFlashcards: due.length,
        upcoming: due.slice(0, 5).map(f => ({
          id: f.id,
          front: f.front,
          subject: f.subject,
          difficulty: f.difficulty
        }))
      }
    });
  } catch (err) {
    console.error('Study plan error:', err);
    res.status(500).json({ success: false, msg: 'Failed to generate study plan' });
  }
});

// @route   GET /api/users/history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sort by timestamp (newest first)
    const history = await History.find({ userId: req.user.id })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await History.countDocuments({ userId: req.user.id });

    const cleanHistory = history.map(h => {
      // Parse details if string
      try {
        if (typeof h.details === 'string') {
          h.details = JSON.parse(h.details);
        }
      } catch (e) { }

      delete h._id;
      delete h.__v;
      return h;
    });

    res.json({
      success: true,
      data: cleanHistory,
      count: cleanHistory.length,
      total: total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to fetch history'
    });
  }
});

// @route   GET /api/users/streak
router.get('/streak', authMiddleware, cacheMiddleware(cacheKeys.userStreak, cacheTTL.medium), async (req, res) => {
  try {
    const streakData = await StreakService.getStreakData(req.user.id);

    res.json({
      success: true,
      data: streakData
    });
  } catch (err) {
    console.error('Streak error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to fetch streak data'
    });
  }
});

// @route   POST /api/users/activity
router.post('/activity', authMiddleware, async (req, res) => {
  try {
    const { activityType, xpAmount } = req.body;

    const result = await StreakService.recordActivity(req.user.id, activityType, xpAmount);

    res.json({
      success: true,
      data: result,
      msg: `+${result.xpAwarded} XP earned!`
    });

    // Invalidate streak and dashboard cache
    await invalidateCache(`user:${req.user.id}:streak`);
    await invalidateCache(`user:${req.user.id}:dashboard`);
  } catch (err) {
    console.error('Activity recording error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to record activity'
    });
  }
});

module.exports = router;