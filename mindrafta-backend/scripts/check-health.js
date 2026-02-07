require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { isCloudinaryEnabled, cloudinary } = require('../config/cloudinary');

const checkHealth = async () => {
    console.log('--- SYSTEM HEALTH CHECK ---');

    // 1. Check Cloudinary
    console.log('\n[1/3] Checking Cloudinary Configuration...');
    if (isCloudinaryEnabled()) {
        try {
            await cloudinary.api.ping();
            console.log('✅ Cloudinary Configured & Connected');
        } catch (error) {
            console.log('❌ Cloudinary Error:', error.message);
        }
    } else {
        console.log('⚠️ Cloudinary NOT Enabled (Check .env credentials)');
    }

    // 2. Check MongoDB
    console.log('\n[2/3] Checking MongoDB Connection...');
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/mindrafta';
    try {
        await mongoose.connect(mongoUri);
        console.log(`✅ MongoDB Connected (${mongoose.connection.host})`);

        // 3. Simple Data Check
        console.log('\n[3/3] Verifying Database Access...');
        const userCount = await mongoose.connection.collection('users').countDocuments();
        console.log(`✅ Database Accessible (Users found: ${userCount})`);

    } catch (error) {
        console.log('❌ MongoDB Error:', error.message);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

checkHealth();
