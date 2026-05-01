const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const authMiddleware = require('../middleware/authMiddleware');
const AIDispatcher = require('../services/AIDispatcher');
const AudioTranscriptionService = require('../services/AudioTranscriptionService');

// Multer keeps the audio in memory; we write to a temp file before sending to
// whichever transcription tier the dispatcher picks.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  }
});

/** Tag the response with the tier that produced the result. */
const setTierHeader = (res, tier) => { if (tier) res.setHeader('X-AI-Tier', tier); };

/**
 * GET /api/ai/status
 * Public — used by the frontend AIStatusBadge to show which tier is active.
 */
router.get('/status', async (req, res) => {
  try {
    const status = await AIDispatcher.getStatus();
    res.json({ success: true, data: status });
  } catch (err) {
    res.status(500).json({ success: false, msg: 'Failed to read AI status', error: err.message });
  }
});

/**
 * POST /api/ai/transcribe
 */
router.post('/transcribe', [authMiddleware, upload.single('audio')], async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, msg: 'No audio file uploaded.' });
  }

  let tempFilePath = null;
  try {
    const uploadsDir = path.join(__dirname, '..', 'uploads', 'audio');
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

    tempFilePath = path.join(uploadsDir, `${Date.now()}_${req.file.originalname || 'audio.webm'}`);
    fs.writeFileSync(tempFilePath, req.file.buffer);

    const fileInfo = AudioTranscriptionService.getFileInfo(tempFilePath);
    if (fileInfo.maxSizeExceeded) {
      fs.unlinkSync(tempFilePath);
      return res.status(400).json({ success: false, msg: 'Audio file too large. Maximum size is 25MB.' });
    }

    const result = await AudioTranscriptionService.transcribe(tempFilePath, {
      language: req.body.language || 'en',
      prompt: req.body.prompt || ''
    });

    if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);

    setTierHeader(res, result.tier);
    res.json({
      success: true,
      data: {
        transcript: result.text,
        language: result.language,
        duration: result.duration,
        tier: result.tier || 'unknown'
      },
      msg: 'Audio transcribed successfully'
    });
  } catch (error) {
    if (tempFilePath && fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
    res.status(500).json({ success: false, msg: error.message || 'Server error during audio transcription.' });
  }
});

/**
 * POST /api/ai/generate-notes
 */
router.post('/generate-notes', authMiddleware, async (req, res) => {
  const { transcript, noteContent, userContext } = req.body;
  const content = transcript || noteContent;
  if (!content) return res.status(400).json({ success: false, msg: 'Content is required' });

  try {
    const result = await AIDispatcher.generateNotes(content, userContext || {});
    setTierHeader(res, result.meta?.tier);
    res.json({ success: true, data: result, msg: 'Notes generated' });
  } catch (err) {
    res.status(500).json({ success: false, msg: 'Failed to generate notes.' });
  }
});

/**
 * POST /api/ai/generate
 * General single-prompt generator. Falls back through tiers via the dispatcher.
 */
router.post('/generate', authMiddleware, async (req, res) => {
  const { prompt, userContext } = req.body;
  if (!prompt) return res.status(400).json({ success: false, msg: 'Prompt is required' });

  try {
    const { bullets, tier } = await AIDispatcher.summarize(
      userContext ? `User Context: ${userContext}\n\nUser Request: ${prompt}` : prompt
    );
    setTierHeader(res, tier);
    res.json({
      success: true,
      data: { result: bullets.join('\n\n'), tier },
      msg: 'Content generated successfully'
    });
  } catch (err) {
    res.status(500).json({ success: false, msg: 'Failed to generate content.' });
  }
});

/**
 * POST /api/ai/concept-map
 */
router.post('/concept-map', authMiddleware, async (req, res) => {
  const { noteText, userContext, noteId } = req.body;
  if (!noteText) return res.status(400).json({ success: false, msg: 'Note text is required.' });

  try {
    const mapData = await AIDispatcher.generateConceptMap(noteText, userContext || {});
    setTierHeader(res, mapData.meta?.tier);

    // Persist into the source note's aiData if a noteId was provided so
    // /api/study/concept-maps can list it later.
    if (noteId) {
      try {
        const Note = require('../models/Note');
        const note = await Note.findOne({ id: noteId });
        if (note && note.userId === req.user.id) {
          note.aiData = note.aiData || {};
          note.aiData.conceptMap = mapData;
          note.aiProcessed = true;
          note.updatedAt = new Date();
          await note.save();
        }
      } catch { /* persistence is best-effort; map is still returned */ }
    }

    res.json({ success: true, data: mapData, msg: 'Concept map generated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, msg: 'Failed to generate concept map.' });
  }
});

/**
 * POST /api/ai/explain
 * Body: { concept: string, levels?: ['eli5','intermediate','expert'] }
 */
router.post('/explain', authMiddleware, async (req, res) => {
  const { concept, levels } = req.body;
  if (!concept || typeof concept !== 'string' || concept.trim().length < 3) {
    return res.status(400).json({ success: false, msg: 'A concept (min 3 chars) is required.' });
  }
  const validLevels = ['eli5', 'intermediate', 'expert'];
  const requestedLevels = Array.isArray(levels) && levels.length > 0
    ? levels.filter(l => validLevels.includes(l))
    : validLevels;

  try {
    const explanation = await AIDispatcher.explain(concept.trim(), requestedLevels);
    setTierHeader(res, explanation.meta?.tier);
    res.json({ success: true, data: explanation, msg: 'Explanation generated' });
  } catch (err) {
    res.status(500).json({ success: false, msg: 'Failed to generate explanation.' });
  }
});

module.exports = router;
