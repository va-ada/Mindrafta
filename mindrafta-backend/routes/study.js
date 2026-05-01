const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/authMiddleware');
const { cacheMiddleware, cacheKeys, cacheTTL } = require('../middleware/cacheMiddleware');
const { invalidateCache } = require('../config/redis');
const AIQuizGenerator = require('../services/AIQuizGenerator');
const SpacedRepetitionService = require('../services/SpacedRepetitionService');

// Models
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const Note = require('../models/Note');

// ============================================
// FLASHCARD ROUTES
// IMPORTANT: Specific routes (e.g., /generate, /due, /stats) must come BEFORE
// parameterized routes (e.g., /:id) to prevent route shadowing
// Current order is correct: /generate → /due → /stats → /:id/review
// ============================================

// @route   POST /api/study/flashcards/generate
router.post('/flashcards/generate', authMiddleware, async (req, res) => {
  try {
    const { noteContent, count = 5, difficulty = 'medium', subject } = req.body;

    // Validate noteContent
    if (!noteContent) {
      return res.status(400).json({
        success: false,
        msg: 'Note content is required'
      });
    }

    if (typeof noteContent !== 'string') {
      return res.status(400).json({
        success: false,
        msg: 'Note content must be a string'
      });
    }

    const maxContentLength = 50000; // 50KB of text
    if (noteContent.length > maxContentLength) {
      return res.status(400).json({
        success: false,
        msg: `Note content too large. Maximum ${maxContentLength} characters allowed`
      });
    }

    if (noteContent.length < 50) {
      return res.status(400).json({
        success: false,
        msg: 'Note content too short. Minimum 50 characters required'
      });
    }

    // Validate count
    const validCount = Math.max(1, Math.min(20, parseInt(count) || 5));

    // Validate difficulty
    const validDifficulties = ['easy', 'medium', 'hard'];
    const validDifficulty = validDifficulties.includes(difficulty) ? difficulty : 'medium';

    const flashcardsData = await AIQuizGenerator.generateFlashcards(
      noteContent,
      validCount,
      { difficulty: validDifficulty, subject: subject || 'General' }
    );

    // Add to database
    const flashcardsToSave = flashcardsData.map(card => ({
      ...card,
      userId: req.user.id,
      createdAt: new Date()
    }));

    await Flashcard.insertMany(flashcardsToSave);

    // Return the saved cards (need to remove _id etc if we want clean objects, assuming frontend uses 'id')
    // insertMany returns the docs
    // We already have flashcardsData with UUIDs which is what frontend likely uses

    res.json({
      success: true,
      data: flashcardsData,
      msg: `Generated ${flashcardsData.length} flashcards`
    });
  } catch (err) {
    console.error('Flashcard generation error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to generate flashcards'
    });
  }
});

// @route   POST /api/study/quizzes/generate
router.post('/quizzes/generate', authMiddleware, async (req, res) => {
  try {
    const { noteContent, questionCount = 5, difficulty = 'medium', type = 'multiple-choice' } = req.body;

    if (!noteContent) {
      return res.status(400).json({
        success: false,
        msg: 'Note content is required'
      });
    }

    // Use AI-powered quiz generation
    // Assuming AIQuizGenerator is stateless and returns a plain object
    const quizData = await AIQuizGenerator.generateQuiz(noteContent, questionCount, { difficulty });

    // Add to database
    const newQuiz = new Quiz({
      ...quizData,
      userId: req.user.id,
      createdAt: new Date()
    });

    await newQuiz.save();

    const quizObj = newQuiz.toObject();
    delete quizObj._id;
    delete quizObj.__v;

    res.json({
      success: true,
      data: quizObj,
      msg: 'Quiz generated successfully'
    });
  } catch (err) {
    console.error('Quiz generation error:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to generate quiz'
    });
  }
});

// @route   GET /api/study/flashcards
router.get('/flashcards', authMiddleware, async (req, res) => {
  try {
    const { subject, difficulty, noteId } = req.query;

    const query = { userId: req.user.id };
    if (subject) query.subject = subject;
    if (difficulty) query.difficulty = difficulty;
    if (noteId) query.noteId = noteId;

    const flashcards = await Flashcard.find(query)
      .select('-_id -__v')
      .lean();

    res.json({
      success: true,
      data: flashcards,
      count: flashcards.length
    });
  } catch (err) {
    console.error('Error fetching flashcards:', err);
    res.status(500).json({
      success: false,
      msg: 'Server error'
    });
  }
});

// @route   GET /api/study/quizzes
router.get('/quizzes', authMiddleware, async (req, res) => {
  try {
    const { subject, difficulty, noteId } = req.query;

    const query = { userId: req.user.id };
    if (subject) query.subject = subject;
    if (difficulty) query.difficulty = difficulty;
    if (noteId) query.noteId = noteId;

    const quizzes = await Quiz.find(query)
      .select('-_id -__v')
      .lean();

    res.json({
      success: true,
      data: quizzes,
      count: quizzes.length
    });
  } catch (err) {
    console.error('Error fetching quizzes:', err);
    res.status(500).json({
      success: false,
      msg: 'Server error'
    });
  }
});

// @route   GET /api/study/concept-maps
// @desc    List every concept map this user has saved (one per note that
//          had its `aiData.conceptMap` populated by /api/ai/concept-map)
router.get('/concept-maps', authMiddleware, async (req, res) => {
  try {
    const notes = await Note.find({
      userId: req.user.id,
      'aiData.conceptMap': { $exists: true, $ne: null }
    })
      .select('id title subject aiData createdAt updatedAt -_id')
      .sort({ updatedAt: -1 })
      .lean();

    const maps = notes.map(n => ({
      noteId: n.id,
      title: n.title,
      subject: n.subject,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      graph: n.aiData?.conceptMap || null,
      nodeCount: countNodes(n.aiData?.conceptMap?.root)
    }));

    res.json({ success: true, data: maps, count: maps.length });
  } catch (err) {
    console.error('Concept-maps fetch error:', err);
    res.status(500).json({ success: false, msg: 'Failed to fetch concept maps' });
  }
});

function countNodes(root) {
  if (!root) return 0;
  return 1 + (root.children || []).reduce((acc, c) => acc + countNodes(c), 0);
}

// ============================================
// SPACED REPETITION ENDPOINTS
// ============================================

// @route   GET /api/study/flashcards/due
// @desc    Get flashcards due for review today
router.get('/flashcards/due', authMiddleware, async (req, res) => {
  try {
    // We can fetch all and filter in JS if the SpacedRepetitionService logic is complex, 
    // or filter in DB if simple. 
    // SpacedRepetitionService.getCardsForReview likely checks nextReviewDate.
    // Let's implement DB filtering for efficiency.
    const now = new Date(); // ISO string comparison usually works if stored as ISO string or Date object

    // Find cards where nextReviewDate <= now
    const dueCards = await Flashcard.find({
      userId: req.user.id,
      nextReviewDate: { $lte: now }
    })
      .select('-_id -__v')
      .lean();

    res.json({
      success: true,
      data: dueCards,
      count: dueCards.length,
      msg: `${dueCards.length} card(s) due for review`
    });
  } catch (err) {
    console.error('Error fetching due flashcards:', err);
    res.status(500).json({
      success: false,
      msg: 'Server error'
    });
  }
});

// @route   GET /api/study/flashcards/stats
// @desc    Get spaced repetition statistics
router.get('/flashcards/stats', authMiddleware, cacheMiddleware(cacheKeys.flashcardStats, cacheTTL.medium), async (req, res) => {
  try {
    const allFlashcards = await Flashcard.find({ userId: req.user.id }).lean();
    const stats = SpacedRepetitionService.getStudyStats(allFlashcards);

    res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    console.error('Error fetching flashcard stats:', err);
    res.status(500).json({
      success: false,
      msg: 'Server error'
    });
  }
});

// @route   POST /api/study/flashcards/:id/review
// @desc    Submit review result for a flashcard (quality: 0-5)
router.post('/flashcards/:id/review', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { quality } = req.body;

    // Validate quality
    if (quality === undefined || quality < 0 || quality > 5) {
      return res.status(400).json({
        success: false,
        msg: 'Quality must be between 0 and 5'
      });
    }

    // Find the flashcard
    const flashcard = await Flashcard.findOne({ id: id, userId: req.user.id });

    if (!flashcard) {
      return res.status(404).json({
        success: false,
        msg: 'Flashcard not found'
      });
    }

    // Calculate next review using SM-2
    // SpacedRepetitionService expects an object, not a mongoose doc, but it might work if we pass doc or object
    // It likely returns updates.
    const updatedCardData = SpacedRepetitionService.calculateNextReview(flashcard.toObject(), quality);

    // Update in database
    flashcard.interval = updatedCardData.interval;
    flashcard.repetitions = updatedCardData.repetitions;
    flashcard.easeFactor = updatedCardData.easeFactor;
    flashcard.nextReviewDate = updatedCardData.nextReviewDate;
    flashcard.reviewCount = updatedCardData.reviewCount;
    flashcard.lastReviewDate = updatedCardData.lastReviewDate;

    // We should probably also track history/stats? (Assuming SpacedRepetitionService does pure calculation)

    await flashcard.save();

    const intervalText = SpacedRepetitionService.getIntervalText(updatedCardData.interval);

    res.json({
      success: true,
      data: flashcard.toObject(), // Send back updated card without internal fields potentially
      msg: `Card scheduled for review in ${intervalText}`,
      nextReview: {
        date: updatedCardData.nextReviewDate,
        interval: updatedCardData.interval,
        text: intervalText
      }
    });

    // Invalidate flashcard stats and dashboard cache (non-blocking)
    Promise.all([
      invalidateCache(`user:${req.user.id}:flashcard-stats`),
      invalidateCache(`user:${req.user.id}:dashboard`)
    ]).catch(err => {
      console.warn('Cache invalidation failed (non-critical):', err.message);
    });
  } catch (err) {
    console.error('Error reviewing flashcard:', err);
    res.status(500).json({
      success: false,
      msg: 'Server error'
    });
  }
});

module.exports = router;