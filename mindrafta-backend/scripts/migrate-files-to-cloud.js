const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
// Load env vars
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const Note = require('../models/Note');
const CloudStorageService = require('../services/CloudStorageService');
const { isCloudinaryEnabled } = require('../config/cloudinary');

const migrate = async () => {
    try {
        console.log('Starting migration...');

        if (!isCloudinaryEnabled()) {
            console.error('Cloudinary is not enabled or configured properly. Migration aborted.');
            process.exit(1);
        }

        await connectDB();

        // Find notes marked as having a file path but miss cloud data
        const notesToMigrate = await Note.find({
            filePath: { $exists: true, $ne: null },
            $or: [
                { fileUrl: { $exists: false } },
                { fileUrl: null },
                { fileUrl: '' }
            ]
        });

        console.log(`Found ${notesToMigrate.length} notes to migrate.`);

        let successCount = 0;
        let failCount = 0;
        let skipCount = 0;

        for (const note of notesToMigrate) {
            console.log(`Processing: ${note.title} (${note.id})`);

            // Construct local path. Note.filePath is relative like "uploads/..."
            const localPath = path.join(__dirname, '..', note.filePath);

            if (!fs.existsSync(localPath)) {
                console.warn(`[SKIP] File not found at ${localPath}`);
                skipCount++;
                continue;
            }

            try {
                // Upload
                const result = await CloudStorageService.uploadFile(localPath, {
                    folder: `mindrafta/${note.userId}`,
                    mimetype: note.mimetype
                });

                if (result.success) {
                    note.fileUrl = result.url;
                    note.cloudinaryId = result.publicId;
                    note.cloudinaryResourceType = result.resourceType;

                    await note.save();
                    console.log(`[SUCCESS] Migrated ${note.id} -> ${result.url}`);

                    // Rename local file ensuring we don't break audio if we needed it, 
                    // but for migration cleanup we often want to free space.
                    // Renaming is safer than deleting immediately.
                    const backupPath = localPath + '.migrated';
                    fs.renameSync(localPath, backupPath);
                    successCount++;
                } else {
                    console.error(`[FAIL] Upload failed: ${result.error}`);
                    failCount++;
                }
            } catch (err) {
                console.error(`[ERROR] Processing note ${note.id}: ${err.message}`);
                failCount++;
            }
        }

        console.log('--- Migration Summary ---');
        console.log(`Total found: ${notesToMigrate.length}`);
        console.log(`Success: ${successCount}`);
        console.log(`Failed: ${failCount}`);
        console.log(`Skipped (not found): ${skipCount}`);

        process.exit(0);
    } catch (err) {
        console.error('Migration script error:', err);
        process.exit(1);
    }
};

migrate();
