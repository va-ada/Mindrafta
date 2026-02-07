module.exports = {
  // File upload limits
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  
  // Supported file types
  SUPPORTED_FILE_TYPES: {
    documents: ['pdf', 'doc', 'docx', 'txt'],
    images: ['jpg', 'jpeg', 'png', 'gif'],
    audio: ['mp3', 'wav', 'mp4'],
    presentations: ['pptx', 'ppt'],
    spreadsheets: ['xlsx', 'xls']
  },
  
  // AI models
  AI_MODELS: {
    GEMINI: 'gemini-1.5-flash',
    OPENAI: 'gpt-4'
  },
  
  // Default quiz settings
  QUIZ_DEFAULTS: {
    QUESTION_COUNT: 10,
    DIFFICULTY: 'medium',
    TIME_LIMIT: 1800 // 30 minutes
  },
  
  // Flashcard settings
  FLASHCARD_DEFAULTS: {
    COUNT: 8,
    EASE_FACTOR: 2.5,
    INITIAL_INTERVAL: 1
  }
};