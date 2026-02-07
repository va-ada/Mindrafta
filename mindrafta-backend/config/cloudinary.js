const cloudinary = require('cloudinary').v2;

/**
 * Initialize Cloudinary configuration.
 * Reads credentials from environment variables.
 */
const configureCloudinary = () => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
        console.warn('⚠️ Cloudinary not configured - using local storage');
        return false;
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true
    });

    console.log('☁️ Cloudinary configured successfully');
    return true;
};

/**
 * Check if Cloudinary is available.
 */
const isCloudinaryEnabled = () => {
    return !!(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
};

module.exports = {
    cloudinary,
    configureCloudinary,
    isCloudinaryEnabled
};
