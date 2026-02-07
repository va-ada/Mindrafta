/**
 * Audio Transcription Service
 * Uses OpenAI Whisper API for speech-to-text transcription
 */

const fs = require('fs');
const path = require('path');

// Lazy-initialized OpenAI client (prevents crash when no API key)
let openai = null;

const getOpenAIClient = () => {
    if (!openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your-openai-api-key-here') {
        const OpenAI = require('openai');
        openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
    }
    return openai;
};

class AudioTranscriptionService {

    /**
     * Transcribe audio file using OpenAI Whisper
     * @param {string} filePath - Path to the audio file
     * @param {Object} options - Transcription options
     * @returns {Promise<Object>} Transcription result
     */
    static async transcribe(filePath, options = {}) {
        const { language = 'en', prompt = '' } = options;

        try {
            console.log(`[AudioTranscriptionService] Transcribing: ${filePath}`);

            // Check if file exists
            if (!fs.existsSync(filePath)) {
                throw new Error('Audio file not found');
            }

            // Get file stats for logging
            const stats = fs.statSync(filePath);
            console.log(`[AudioTranscriptionService] File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);

            // Check if we have a valid API key
            if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your-openai-api-key-here') {
                console.log('[AudioTranscriptionService] No valid OpenAI API key, using mock transcription');
                return this.mockTranscribe(filePath);
            }

            // Create file stream for upload
            const fileStream = fs.createReadStream(filePath);

            // Get OpenAI client
            const client = getOpenAIClient();
            if (!client) {
                console.log('[AudioTranscriptionService] OpenAI client not available, using mock');
                return this.mockTranscribe(filePath);
            }

            // Call Whisper API
            const transcription = await client.audio.transcriptions.create({
                file: fileStream,
                model: 'whisper-1',
                language: language,
                prompt: prompt,
                response_format: 'verbose_json', // Get timestamps and more info
            });

            console.log(`[AudioTranscriptionService] Transcription complete: ${transcription.text.substring(0, 100)}...`);

            return {
                success: true,
                text: transcription.text,
                language: transcription.language || language,
                duration: transcription.duration || null,
                words: transcription.words || [],
                segments: transcription.segments || []
            };

        } catch (error) {
            console.error('[AudioTranscriptionService] Error:', error.message);

            // Fallback to mock if API fails
            if (error.code === 'ENOENT' || error.message.includes('API')) {
                console.log('[AudioTranscriptionService] Falling back to mock transcription');
                return this.mockTranscribe(filePath);
            }

            throw error;
        }
    }

    /**
     * Mock transcription for development/testing
     * @param {string} filePath - Path to the audio file
     * @returns {Object} Mock transcription result
     */
    static mockTranscribe(filePath) {
        const mockTexts = [
            `Today's lecture covers the fundamentals of machine learning. We'll explore supervised learning, 
       where the model learns from labeled data, and unsupervised learning, which finds patterns in unlabeled data.
       Key concepts include neural networks, gradient descent, and overfitting prevention.`,

            `Welcome to this session on data structures. We'll begin with arrays and linked lists, 
       then move on to trees and graphs. Understanding these structures is crucial for algorithm design.
       Remember, choosing the right data structure can make your code significantly more efficient.`,

            `In this lecture, we'll discuss the principles of object-oriented programming.
       The four main pillars are encapsulation, abstraction, inheritance, and polymorphism.
       These concepts help us write modular, reusable, and maintainable code.`
        ];

        const randomText = mockTexts[Math.floor(Math.random() * mockTexts.length)];

        console.log('[AudioTranscriptionService] Using mock transcription');

        return {
            success: true,
            text: randomText,
            language: 'en',
            duration: Math.floor(Math.random() * 600) + 60, // 1-10 minutes
            words: [],
            segments: [],
            isMock: true
        };
    }

    /**
     * Validate audio file format
     * @param {string} filePath - Path to the audio file
     * @returns {boolean} Whether the file is supported
     */
    static validateAudioFile(filePath) {
        const supportedFormats = ['.mp3', '.mp4', '.mpeg', '.mpga', '.m4a', '.wav', '.webm', '.ogg'];
        const ext = path.extname(filePath).toLowerCase();
        return supportedFormats.includes(ext);
    }

    /**
     * Get file info for validation
     * @param {string} filePath - Path to the audio file
     * @returns {Object} File information
     */
    static getFileInfo(filePath) {
        const stats = fs.statSync(filePath);
        const ext = path.extname(filePath).toLowerCase();

        return {
            path: filePath,
            size: stats.size,
            sizeInMB: (stats.size / 1024 / 1024).toFixed(2),
            extension: ext,
            isSupported: this.validateAudioFile(filePath),
            maxSizeExceeded: stats.size > 25 * 1024 * 1024 // Whisper limit is 25MB
        };
    }
}

module.exports = AudioTranscriptionService;
