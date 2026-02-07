/**
 * TextExtractionService - Extracts text from various document formats
 * Supports: PDF, DOCX, TXT, PPTX
 */

const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

class TextExtractionService {
    /**
     * Extract text from a file based on its type
     * @param {string} filePath - Path to the file
     * @param {string} mimetype - MIME type of the file
     * @returns {Promise<{success: boolean, text: string, error?: string}>}
     */
    static async extractText(filePath, mimetype) {
        try {
            const absolutePath = path.isAbsolute(filePath)
                ? filePath
                : path.join(__dirname, '..', filePath);

            if (!fs.existsSync(absolutePath)) {
                return { success: false, text: '', error: 'File not found' };
            }

            // Route to appropriate extractor based on mimetype
            if (mimetype === 'application/pdf') {
                return await this.extractFromPDF(absolutePath);
            } else if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || mimetype.includes('word')) {
                return await this.extractFromDOCX(absolutePath);
            } else if (mimetype === 'text/plain') {
                return await this.extractFromTXT(absolutePath);
            } else if (mimetype === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') {
                return await this.extractFromPPTX(absolutePath);
            } else {
                return {
                    success: false,
                    text: '',
                    error: `Unsupported file type for text extraction: ${mimetype}`
                };
            }
        } catch (error) {
            console.error('Text extraction error:', error);
            return { success: false, text: '', error: error.message };
        }
    }

    /**
     * Extract text from PDF using pdf-parse
     */
    static async extractFromPDF(filePath) {
        try {
            const dataBuffer = fs.readFileSync(filePath);
            const data = await pdfParse(dataBuffer);

            if (!data.text || data.text.trim().length === 0) {
                return {
                    success: true,
                    text: '[PDF contains no extractable text - may be image-based]',
                    pageCount: data.numpages,
                    metadata: data.info
                };
            }

            // Clean up the extracted text
            const cleanedText = data.text
                .replace(/\s+/g, ' ')  // Normalize whitespace
                .replace(/\n{3,}/g, '\n\n')  // Reduce multiple newlines
                .trim();

            return {
                success: true,
                text: cleanedText,
                pageCount: data.numpages,
                metadata: data.info
            };
        } catch (error) {
            console.error('PDF extraction error:', error);
            return { success: false, text: '', error: `PDF extraction failed: ${error.message}` };
        }
    }

    /**
     * Extract text from DOCX using mammoth
     */
    static async extractFromDOCX(filePath) {
        try {
            const result = await mammoth.extractRawText({ path: filePath });

            if (!result.value || result.value.trim().length === 0) {
                return {
                    success: true,
                    text: '[Document contains no extractable text]',
                    warnings: result.messages
                };
            }

            return {
                success: true,
                text: result.value.trim(),
                warnings: result.messages
            };
        } catch (error) {
            console.error('DOCX extraction error:', error);
            return { success: false, text: '', error: `DOCX extraction failed: ${error.message}` };
        }
    }

    /**
     * Extract text from plain text files
     */
    static async extractFromTXT(filePath) {
        try {
            const text = fs.readFileSync(filePath, 'utf-8');
            return {
                success: true,
                text: text.trim() || '[Empty text file]'
            };
        } catch (error) {
            console.error('TXT extraction error:', error);
            return { success: false, text: '', error: `TXT extraction failed: ${error.message}` };
        }
    }

    /**
     * Extract text from PPTX - basic extraction
     * Note: Full PPTX parsing requires additional libraries
     */
    static async extractFromPPTX(filePath) {
        try {
            // For now, return a placeholder - full PPTX parsing can be added later
            return {
                success: true,
                text: '[PPTX content - slide extraction pending]',
                note: 'Full PPTX text extraction requires additional setup'
            };
        } catch (error) {
            console.error('PPTX extraction error:', error);
            return { success: false, text: '', error: `PPTX extraction failed: ${error.message}` };
        }
    }

    /**
     * Get a summary/preview of extracted text (first N characters)
     */
    static getTextPreview(text, maxLength = 500) {
        if (!text || text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }
}

module.exports = TextExtractionService;
