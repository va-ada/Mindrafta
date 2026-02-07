const { cloudinary, isCloudinaryEnabled } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

/**
 * Cloud Storage Service - Handles file uploads to Cloudinary
 */
class CloudStorageService {
    /**
     * Upload a file to Cloudinary.
     * @param {string} filePath - Local file path
     * @param {Object} options - Upload options
     * @returns {Promise<Object>} Upload result with url and publicId
     */
    static async uploadFile(filePath, options = {}) {
        if (!isCloudinaryEnabled()) {
            console.log('[CloudStorage] Cloudinary not configured, using local storage');
            return {
                success: false,
                useLocal: true,
                error: 'Cloudinary not configured'
            };
        }

        try {
            const uploadOptions = {
                folder: options.folder || 'mindrafta/uploads',
                resource_type: options.resourceType || 'auto',
                use_filename: true,
                unique_filename: true,
                ...options
            };

            // For audio/video files, use 'video' resource type
            if (options.mimetype) {
                if (options.mimetype.startsWith('audio/') || options.mimetype.startsWith('video/')) {
                    uploadOptions.resource_type = 'video';
                } else if (options.mimetype.startsWith('image/')) {
                    uploadOptions.resource_type = 'image';
                } else {
                    uploadOptions.resource_type = 'raw'; // PDFs, docs, etc.
                }
            }

            console.log(`[CloudStorage] Uploading: ${path.basename(filePath)}`);

            const result = await cloudinary.uploader.upload(filePath, uploadOptions);

            console.log(`[CloudStorage] Upload success: ${result.public_id}`);

            return {
                success: true,
                url: result.secure_url,
                publicId: result.public_id,
                resourceType: result.resource_type,
                format: result.format,
                bytes: result.bytes,
                originalFilename: result.original_filename
            };
        } catch (error) {
            console.error('[CloudStorage] Upload error:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Delete a file from Cloudinary.
     * @param {string} publicId - Cloudinary public ID
     * @param {string} resourceType - 'image', 'video', or 'raw'
     * @returns {Promise<Object>} Deletion result
     */
    static async deleteFile(publicId, resourceType = 'raw') {
        if (!isCloudinaryEnabled() || !publicId) {
            return { success: false, error: 'Cloudinary not configured or no publicId' };
        }

        try {
            console.log(`[CloudStorage] Deleting: ${publicId}`);

            const result = await cloudinary.uploader.destroy(publicId, {
                resource_type: resourceType
            });

            return {
                success: result.result === 'ok',
                result: result.result
            };
        } catch (error) {
            console.error('[CloudStorage] Delete error:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get a secure URL for a file (useful for private files).
     * @param {string} publicId - Cloudinary public ID
     * @param {Object} options - Transformation options
     * @returns {string} Secure URL
     */
    static getSecureUrl(publicId, options = {}) {
        if (!publicId) return null;

        return cloudinary.url(publicId, {
            secure: true,
            ...options
        });
    }

    /**
     * Upload file and clean up local temp file.
     * @param {string} localPath - Local file path
     * @param {Object} options - Upload options
     * @returns {Promise<Object>} Upload result
     */
    static async uploadAndCleanup(localPath, options = {}) {
        const result = await this.uploadFile(localPath, options);

        // If upload succeeded, delete local file
        if (result.success && fs.existsSync(localPath)) {
            try {
                fs.unlinkSync(localPath);
                console.log(`[CloudStorage] Cleaned up local file: ${path.basename(localPath)}`);
            } catch (err) {
                console.warn(`[CloudStorage] Failed to cleanup: ${err.message}`);
            }
        }

        return result;
    }
}

module.exports = CloudStorageService;
