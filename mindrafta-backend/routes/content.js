const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/authMiddleware');
const TextExtractionService = require('../services/TextExtractionService');
const SynergisticAICore = require('../services/SynergisticAICore');
const AudioTranscriptionService = require('../services/AudioTranscriptionService');

// Models
const Note = require('../models/Note');
const History = require('../models/History');
const User = require('../models/User');

// Cache
const { invalidateCache } = require('../config/redis');

// Cloud Storage
const { configureCloudinary, isCloudinaryEnabled } = require('../config/cloudinary');
const CloudStorageService = require('../services/CloudStorageService');

// Initialize Cloudinary if configured
configureCloudinary();

// Enhanced file storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + uuidv4();
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB for audio files
  },
  fileFilter: function (req, file, cb) {
    console.log('File received:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });

    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|mp3|wav|mp4|webm|ogg|m4a|aac|flac|pptx|xlsx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

    const allowedMimeTypes = [
      'audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp3', 'audio/mpeg',
      'audio/mp4', 'audio/m4a', 'audio/aac', 'audio/flac',
      'video/webm', 'video/mp4',
      'application/pdf', 'text/plain',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif'
    ];

    const mimetypeAllowed = allowedMimeTypes.includes(file.mimetype) || file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/');

    if (mimetypeAllowed || extname) {
      console.log('File accepted:', file.originalname);
      return cb(null, true);
    } else {
      console.log('File rejected:', file.mimetype);
      cb(new Error(`File type not supported. Received: ${file.mimetype}`));
    }
  }
});

/**
 * Escape regex special characters to prevent ReDoS
 * @param {string} str - String to escape
 * @returns {string} Escaped string safe for regex
 */
const escapeRegex = (str) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Helper function to determine file type
const getFileType = (mimetype) => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('audio/')) return 'audio';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype === 'application/pdf') return 'pdf';
  if (mimetype.includes('word')) return 'document';
  if (mimetype.includes('presentation')) return 'presentation';
  if (mimetype.includes('spreadsheet')) return 'spreadsheet';
  return 'document';
};

// @route   GET /api/content/notes
router.get('/notes', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, subject } = req.query;

    // Validate pagination parameters
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 20)); // Cap at 100

    // Build query
    const query = { userId: req.user.id };

    if (search) {
      // Validate search input
      if (typeof search !== 'string' || search.length === 0) {
        return res.status(400).json({
          success: false,
          msg: 'Invalid search parameter'
        });
      }

      // Limit search length to prevent abuse
      const maxSearchLength = 100;
      const sanitizedSearch = search.substring(0, maxSearchLength);

      // Escape regex special characters
      const escapedSearch = escapeRegex(sanitizedSearch);

      query.$or = [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { extractedText: { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    if (subject) {
      query.subject = subject;
    }

    // Pagination
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const notes = await Note.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Note.countDocuments(query);

    // Transform Mongoose docs to objects
    const notesData = notes.map(note => {
      const obj = note.toObject();
      delete obj._id;
      delete obj.__v;
      return obj;
    });

    res.json({
      success: true,
      data: notesData,
      count: notesData.length,
      total: total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (err) {
    console.error('Error fetching notes:', err);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

// @route   GET /api/content/notes/:id
router.get('/notes/:id', authMiddleware, async (req, res) => {
  try {
    const note = await Note.findOne({ id: req.params.id, userId: req.user.id });

    if (!note) {
      return res.status(404).json({ success: false, msg: 'Note not found' });
    }

    const noteObj = note.toObject();
    delete noteObj._id;
    delete noteObj.__v;

    res.json({
      success: true,
      data: noteObj
    });
  } catch (err) {
    console.error('Error fetching note:', err);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

// @route   POST /api/content/upload
router.post('/upload', [authMiddleware, upload.single('file')], async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, msg: 'Please upload a file' });
  }

  try {
    const { subject, description } = req.body;
    const filePath = `uploads/${req.file.filename}`;
    const absolutePath = path.join(__dirname, '..', filePath);

    // Extract text from the uploaded file
    let extractedText = 'Content extraction pending';
    let processingStatus = 'file_uploaded';

    if (!req.file.mimetype.startsWith('audio/') && !req.file.mimetype.startsWith('video/')) {
      const extraction = await TextExtractionService.extractText(absolutePath, req.file.mimetype);
      if (extraction.success) {
        extractedText = extraction.text;
        processingStatus = 'text_extracted';
      } else {
        extractedText = extraction.error || 'Text extraction failed';
        processingStatus = 'extraction_failed';
      }
    } else {
      extractedText = 'Audio/video file - transcription pending';
      processingStatus = 'audio_uploaded';
    }

    const newNote = new Note({
      id: uuidv4(),
      userId: req.user.id,
      title: req.file.originalname,
      subject: subject || 'General',
      description: description || '',
      filePath: filePath,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      mimetype: req.file.mimetype,
      type: getFileType(req.file.mimetype),
      extractedText: extractedText,
      textPreview: TextExtractionService.getTextPreview(extractedText, 500),
      content: extractedText,
      processingStatus: processingStatus,
      aiProcessed: false,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Upload to Cloudinary if configured
    if (isCloudinaryEnabled()) {
      const cloudResult = await CloudStorageService.uploadFile(absolutePath, {
        mimetype: req.file.mimetype,
        folder: `mindrafta/${req.user.id}`
      });

      if (cloudResult.success) {
        newNote.fileUrl = cloudResult.url;
        newNote.cloudinaryId = cloudResult.publicId;
        newNote.cloudinaryResourceType = cloudResult.resourceType;
        console.log(`☁️ File uploaded to Cloudinary: ${cloudResult.publicId}`);

        // Delete local file after successful cloud upload (except audio - needed for transcription)
        if (!req.file.mimetype.startsWith('audio/') && !req.file.mimetype.startsWith('video/')) {
          try {
            await fs.promises.unlink(absolutePath);
            console.log(`🗑️ Local file deleted: ${req.file.filename}`);
          } catch (unlinkError) {
            console.warn('Failed to delete local file:', {
              file: absolutePath,
              error: unlinkError.message
            });
            // Non-fatal - file uploaded to cloud successfully
          }
        }
      }
    }

    await newNote.save();

    // Add to history
    const historyEntry = new History({
      id: uuidv4(),
      userId: req.user.id,
      action: `Uploaded ${req.file.mimetype.startsWith('audio/') ? 'audio' : 'file'}: ${req.file.originalname}`,
      details: JSON.stringify({
        fileSize: req.file.size,
        fileType: req.file.mimetype,
        subject: subject || 'General'
      }),
      timestamp: new Date().toISOString()
    });
    await historyEntry.save();

    const noteObj = newNote.toObject();
    delete noteObj._id;
    delete noteObj.__v;

    res.status(201).json({
      success: true,
      msg: 'File uploaded successfully',
      data: noteObj
    });

    // Invalidate dashboard cache (non-blocking, don't await)
    invalidateCache(`user:${req.user.id}:dashboard`).catch(err => {
      console.warn('Cache invalidation failed (non-critical):', err.message);
    });

  } catch (err) {
    console.error('Error uploading file:', err);
    if (req.file && req.file.path) {
      try {
        await fs.promises.unlink(req.file.path);
        console.log('🗑️ Cleaned up failed upload file');
      } catch (unlinkError) {
        console.warn('Failed to cleanup file:', unlinkError.message);
      }
    }
    res.status(500).json({ success: false, msg: 'Server error', error: err.message });
  }
});

// @route   POST /api/content/notes/:id/process
router.post('/notes/:id/process', authMiddleware, async (req, res) => {
  try {
    const note = await Note.findOne({ id: req.params.id, userId: req.user.id });

    if (!note) {
      return res.status(404).json({ success: false, msg: 'Note not found' });
    }

    let contentToProcess = note.extractedText;
    let transcriptData = null;

    // 1. Handle Audio/Video Transcription
    if (note.mimetype && (note.mimetype.startsWith('audio/') || note.mimetype.startsWith('video/'))) {
      const filePath = path.join(__dirname, '..', note.filePath);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, msg: 'Audio file not found on server' });
      }

      const transcriptionResult = await AudioTranscriptionService.transcribe(filePath);
      if (!transcriptionResult.success) {
        throw new Error('Transcription failed');
      }

      contentToProcess = transcriptionResult.text;
      transcriptData = {
        language: transcriptionResult.language,
        duration: transcriptionResult.duration,
        isMock: transcriptionResult.isMock
      };

      note.extractedText = contentToProcess;
      note.transcriptMetadata = transcriptData;
      note.processingStatus = 'transcribed';
      await note.save();
    }

    if (!contentToProcess || contentToProcess.length < 10) {
      return res.status(400).json({ success: false, msg: 'Not enough content to process' });
    }

    // 2. Generate AI Notes
    // Fetch the full user for context (req.user only has .id from JWT)
    const user = await User.findOne({ id: req.user.id });

    const userContext = {
      course: user?.course || 'General',
      college: user?.college || 'Mindrafta University',
      learningStyle: user?.learningStyle || 'Visual'
    };

    const aiResult = await SynergisticAICore.processDualPrompts(contentToProcess, userContext);

    const combinedContent = aiResult.pedagogical +
      "\n\n---\n\n### 📊 Structured Analysis\n" +
      (typeof aiResult.analytical === 'object' ?
        JSON.stringify(aiResult.analytical, null, 2) : aiResult.analytical);

    note.content = combinedContent;
    note.aiData = aiResult;
    note.aiProcessed = true;
    note.processingStatus = 'completed';
    note.updatedAt = new Date().toISOString();

    await note.save();

    const noteObj = note.toObject();
    delete noteObj._id;
    delete noteObj.__v;

    res.json({
      success: true,
      msg: 'Note processed successfully',
      data: noteObj
    });
  } catch (err) {
    console.error('Error processing note:', err);

    // Update status to failed if possible
    try {
      await Note.updateOne(
        { id: req.params.id },
        { processingStatus: 'failed', processingError: err.message }
      );
    } catch (e) { /* ignore */ }

    res.status(500).json({ success: false, msg: 'Server error: ' + err.message });
  }
});

// @route   PUT /api/content/notes/:id
router.put('/notes/:id', authMiddleware, async (req, res) => {
  try {
    const { title, content, subject, description } = req.body;

    const note = await Note.findOne({ id: req.params.id, userId: req.user.id });

    if (!note) {
      return res.status(404).json({ success: false, msg: 'Note not found' });
    }

    if (title) note.title = title;
    if (content) note.content = content;
    if (subject) note.subject = subject;
    if (description) note.description = description;
    note.updatedAt = new Date();

    await note.save();

    const noteObj = note.toObject();
    delete noteObj._id;
    delete noteObj.__v;

    res.json({
      success: true,
      msg: 'Note updated successfully',
      data: noteObj
    });
  } catch (err) {
    console.error('Error updating note:', err);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

// @route   DELETE /api/content/notes/:id
router.delete('/notes/:id', authMiddleware, async (req, res) => {
  try {
    const note = await Note.findOne({ id: req.params.id, userId: req.user.id });

    if (!note) {
      return res.status(404).json({ success: false, msg: 'Note not found' });
    }

    // Delete file from Cloudinary if exists
    if (note.cloudinaryId && isCloudinaryEnabled()) {
      await CloudStorageService.deleteFile(note.cloudinaryId, note.cloudinaryResourceType || 'raw');
    }

    // Delete local file if it exists
    if (note.filePath) {
      const filePath = path.join(__dirname, '..', note.filePath);
      if (fs.existsSync(filePath)) {
        try {
          await fs.promises.unlink(filePath);
          console.log(`🗑️ Deleted local file: ${note.filePath}`);
        } catch (e) {
          console.warn('Failed to delete local file:', {
            file: filePath,
            error: e.message
          });
        }
      }
    }

    await Note.deleteOne({ id: req.params.id });

    // Add to history
    const historyEntry = new History({
      id: uuidv4(),
      userId: req.user.id,
      action: `Deleted note: ${note.title}`,
      details: JSON.stringify({ noteId: req.params.id }),
      timestamp: new Date().toISOString()
    });
    await historyEntry.save();

    res.json({
      success: true,
      msg: 'Note deleted successfully'
    });

    // Invalidate dashboard cache (non-blocking)
    invalidateCache(`user:${req.user.id}:dashboard`).catch(err => {
      console.warn('Cache invalidation failed (non-critical):', err.message);
    });
  } catch (err) {
    console.error('Error deleting note:', err);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

module.exports = router;