const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const authMiddleware = require('../middleware/authMiddleware');
const { callGemini, callOpenAI } = require('../services/aiService');
const SynergisticAICore = require('../services/SynergisticAICore');
const AudioTranscriptionService = require('../services/AudioTranscriptionService');

// Configure multer for audio uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  }
});

// Mock AI responses for development (when API keys are not available)
const mockAIResponse = (prompt, type) => {
  switch (type) {
    case 'enhance':
      return `Enhanced Content:\n\n${prompt}\n\nThis content has been enhanced with additional context, examples, and structured formatting to improve comprehension and learning outcomes.`;

    case 'flashcards':
      return [
        {
          id: '1',
          front: 'What is the main topic?',
          back: 'The main topic is related to the content you provided.',
          difficulty: 'medium'
        },
        {
          id: '2',
          front: 'Key concept?',
          back: 'A key concept extracted from your content.',
          difficulty: 'easy'
        }
      ];

    case 'quiz':
      return {
        title: 'Generated Quiz',
        questions: [
          {
            id: '1',
            question: 'What is the main idea of the provided content?',
            options: ['Option A', 'Option B', 'Option C', 'Option D'],
            correctAnswer: 0,
            explanation: 'This tests understanding of the main concept.'
          }
        ]
      };

    case 'concept-map':
      return {
        root: {
          id: 'root',
          label: 'Main Concept',
          children: [
            {
              id: 'child1',
              label: 'Sub-concept 1',
              children: []
            },
            {
              id: 'child2',
              label: 'Sub-concept 2',
              children: []
            }
          ]
        }
      };

    default:
      return 'Generated AI content based on your input.';
  }
};

// Safe AI call wrapper that falls back to mock responses
const safeAICall = async (prompt, type = 'enhance') => {
  try {
    if (process.env.YOUR_GEMINI_API_KEY && process.env.YOUR_GEMINI_API_KEY !== 'your_gemini_api_key_here') {
      return await callGemini(prompt);
    } else {
      console.log('Using mock AI response - no valid API key found');
      return mockAIResponse(prompt, type);
    }
  } catch (error) {
    console.log('AI call failed, using mock response:', error.message);
    return mockAIResponse(prompt, type);
  }
};

/**
 * @route   POST /api/ai/transcribe
 * @desc    Transcribe audio file using OpenAI Whisper API
 */
router.post('/transcribe', [authMiddleware, upload.single('audio')], async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, msg: 'No audio file uploaded.' });
  }

  let tempFilePath = null;

  try {
    console.log('[Transcribe] Received audio file:', req.file.originalname, req.file.mimetype, req.file.size);

    // Create temp file from buffer
    const uploadsDir = path.join(__dirname, '..', 'uploads', 'audio');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    tempFilePath = path.join(uploadsDir, `${Date.now()}_${req.file.originalname || 'audio.webm'}`);
    fs.writeFileSync(tempFilePath, req.file.buffer);

    // Validate file
    const fileInfo = AudioTranscriptionService.getFileInfo(tempFilePath);
    console.log('[Transcribe] File info:', fileInfo);

    if (fileInfo.maxSizeExceeded) {
      fs.unlinkSync(tempFilePath);
      return res.status(400).json({
        success: false,
        msg: 'Audio file too large. Maximum size is 25MB.'
      });
    }

    // Transcribe using Whisper
    const result = await AudioTranscriptionService.transcribe(tempFilePath, {
      language: req.body.language || 'en',
      prompt: req.body.prompt || ''
    });

    // Clean up temp file
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    if (!result.success) {
      return res.status(500).json({
        success: false,
        msg: 'Transcription failed'
      });
    }

    res.json({
      success: true,
      data: {
        transcript: result.text,
        language: result.language,
        duration: result.duration,
        isMock: result.isMock || false
      },
      msg: 'Audio transcribed successfully'
    });

  } catch (error) {
    console.error('[Transcribe] Error:', error);

    // Clean up temp file on error
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    res.status(500).json({
      success: false,
      msg: error.message || 'Server error during audio transcription.'
    });
  }
});

/**
 * @route   POST /api/ai/generate-notes
 * @desc    Generate comprehensive notes using Synergistic AI Core (Dual Process)
 */
router.post('/generate-notes', authMiddleware, async (req, res) => {
  const { transcript, noteContent, userContext } = req.body;
  const content = transcript || noteContent;

  if (!content) {
    return res.status(400).json({ success: false, msg: 'Content is required' });
  }

  try {
    // Fetch full user profile if not provided in body (Optional optimization)
    // For now, we trust the frontend or use defaults.

    const context = userContext || {
      course: 'General Studies',
      college: 'Mindrafta University',
      learningStyle: 'Balanced'
    };

    console.log(`[API] Generating Dual Notes for context:`, context);

    const result = await SynergisticAICore.processDualPrompts(content, context);

    res.json({
      success: true,
      data: result, // Contains .analytical and .pedagogical keys
      msg: 'Notes generated with Dual AI Processing'
    });

  } catch (err) {
    console.error('Error generating notes:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to generate notes. Please try again.'
    });
  }
});

/**
 * @route   POST /api/ai/generate
 * @desc    General AI content generation
 */
router.post('/generate', authMiddleware, async (req, res) => {
  const { prompt, userContext } = req.body;

  if (!prompt) {
    return res.status(400).json({ success: false, msg: 'Prompt is required' });
  }

  try {
    const contextualPrompt = userContext
      ? `User Context: ${userContext}\n\nUser Request: ${prompt}`
      : prompt;

    const result = await safeAICall(contextualPrompt, 'enhance');

    res.json({
      success: true,
      data: { result },
      msg: 'Content generated successfully'
    });
  } catch (err) {
    console.error('Error in AI generation:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to generate content. Please try again.'
    });
  }
});

/**
 * @route   POST /api/ai/concept-map
 * @desc    Generate AI-powered interactive concept map from notes
 */
router.post('/concept-map', authMiddleware, async (req, res) => {
  const { noteText, userContext } = req.body;

  if (!noteText) {
    return res.status(400).json({ success: false, msg: 'Note text is required.' });
  }

  try {
    // Build AI prompt for concept map generation
    const prompt = `
ROLE: Expert Knowledge Mapper and Visual Learning Specialist

TASK: Analyze the following content and generate a concept map structure.

CONTENT:
"""
${noteText}
"""

INSTRUCTIONS:
1. Identify the MAIN CONCEPT (central topic)
2. Extract 4-6 KEY SUB-CONCEPTS directly related to the main topic
3. For each sub-concept, identify 1-3 CHILD CONCEPTS if relevant
4. Assign a TYPE to each node: "definition", "example", "process", "relationship", "fact"
5. Provide a brief DESCRIPTION for each node (1 sentence)

OUTPUT FORMAT (JSON only):
{
  "root": {
    "id": "root",
    "label": "Main Concept Title",
    "type": "definition",
    "description": "Brief description of the main concept",
    "children": [
      {
        "id": "node1",
        "label": "Sub-concept 1",
        "type": "definition|example|process|relationship|fact",
        "description": "Brief description",
        "children": [
          {
            "id": "node1a",
            "label": "Child concept",
            "type": "example",
            "description": "Brief description",
            "children": []
          }
        ]
      }
    ]
  }
}

IMPORTANT: Return ONLY valid JSON, no markdown or explanation.
`;

    let mapData;

    // Try AI generation
    if (process.env.YOUR_GEMINI_API_KEY && process.env.YOUR_GEMINI_API_KEY !== 'your_gemini_api_key_here') {
      const aiResponse = await callGemini(prompt);

      // Parse the JSON response
      let jsonStr = aiResponse;

      // Clean up markdown if present
      if (jsonStr.includes('```json')) {
        jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (jsonStr.includes('```')) {
        jsonStr = jsonStr.replace(/```\n?/g, '');
      }

      try {
        mapData = JSON.parse(jsonStr.trim());
      } catch (parseError) {
        console.error('Failed to parse concept map JSON:', parseError);
        // Generate smart fallback based on content
        mapData = generateFallbackMap(noteText);
      }
    } else {
      // Generate smart fallback based on content
      mapData = generateFallbackMap(noteText);
    }

    res.json({
      success: true,
      data: mapData,
      msg: 'Concept map generated successfully'
    });

  } catch (err) {
    console.error('Error generating concept map:', err);
    res.status(500).json({
      success: false,
      msg: 'Failed to generate concept map. Please try again.'
    });
  }
});

// Helper: Generate fallback concept map from content
function generateFallbackMap(content) {
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const words = content.split(/\s+/);

  // Extract key terms (capitalized words, longer words)
  const keyTerms = words
    .filter(w => w.length > 5 && /^[A-Z]/.test(w))
    .slice(0, 6);

  const mainTopic = sentences[0]?.trim().split(' ').slice(0, 4).join(' ') || 'Main Concept';

  return {
    root: {
      id: 'root',
      label: mainTopic,
      type: 'definition',
      description: sentences[0]?.trim() || 'Central concept from your notes',
      children: keyTerms.map((term, i) => ({
        id: `node${i + 1}`,
        label: term.replace(/[^a-zA-Z]/g, ''),
        type: ['definition', 'example', 'process', 'relationship', 'fact'][i % 5],
        description: sentences[i + 1]?.trim() || `Related concept: ${term}`,
        children: []
      }))
    }
  };
}

module.exports = router;