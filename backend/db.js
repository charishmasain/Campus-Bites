const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        const uri = process.env.MONGODB_URI;
        if (!uri || uri === 'YOUR_MONGODB_URI_HERE') {
            console.warn('⚠️ MONGODB_URI is missing or not configured correctly in .env file!');
            console.warn('Proceeding with caution. Database connections will fail.');
            return;
        }

        const conn = await mongoose.connect(uri);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error connecting to MongoDB: ${error.message}`);
        console.warn('⚠️ Server will continue without database. Some features may not work.');
    }
};

module.exports = connectDB;
