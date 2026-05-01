/**
 * AudioTranscriptionService
 *
 * Public surface: `transcribe(filePath, options)` — delegates to AIDispatcher
 * which picks Cloud Whisper (OpenAI) → Local Whisper-tiny (transformers.js)
 * → heuristic placeholder. Direct cloud call lives in `_cloudTranscribe` so
 * the dispatcher can invoke it without a circular require.
 */

const fs = require('fs');
const path = require('path');
const { getOpenAIKey } = require('./aiService');

let openai = null;
const getOpenAIClient = () => {
    const apiKey = getOpenAIKey();
    if (!openai && apiKey) {
        const OpenAI = require('openai');
        openai = new OpenAI({ apiKey });
    }
    return openai;
};

class AudioTranscriptionService {

    static async transcribe(filePath, options = {}) {
        if (!fs.existsSync(filePath)) {
            throw new Error('Audio file not found');
        }
        // Lazy-require the dispatcher to avoid circular import at module load.
        const AIDispatcher = require('./AIDispatcher');
        return AIDispatcher.transcribe(filePath, options);
    }

    /**
     * Direct cloud-only transcription, called by AIDispatcher when the cloud
     * tier is selected. Throws on any error so the dispatcher can fall through.
     */
    static async _cloudTranscribe(filePath, options = {}) {
        const { language = 'en', prompt = '' } = options;
        const client = getOpenAIClient();
        if (!client) throw new Error('OpenAI Whisper client not configured.');

        const fileStream = fs.createReadStream(filePath);
        const transcription = await client.audio.transcriptions.create({
            file: fileStream,
            model: 'whisper-1',
            language,
            prompt,
            response_format: 'verbose_json'
        });
        return {
            success: true,
            text: transcription.text,
            language: transcription.language || language,
            duration: transcription.duration || null,
            words: transcription.words || [],
            segments: transcription.segments || []
        };
    }

    static validateAudioFile(filePath) {
        const supported = ['.mp3', '.mp4', '.mpeg', '.mpga', '.m4a', '.wav', '.webm', '.ogg'];
        return supported.includes(path.extname(filePath).toLowerCase());
    }

    static getFileInfo(filePath) {
        const stats = fs.statSync(filePath);
        const ext = path.extname(filePath).toLowerCase();
        return {
            path: filePath,
            size: stats.size,
            sizeInMB: (stats.size / 1024 / 1024).toFixed(2),
            extension: ext,
            isSupported: this.validateAudioFile(filePath),
            // Whisper cloud caps at 25MB; local tier has no hard cap but slows
            // down beyond a few minutes of audio. Frontend warns at 25MB.
            maxSizeExceeded: stats.size > 25 * 1024 * 1024
        };
    }
}

module.exports = AudioTranscriptionService;
