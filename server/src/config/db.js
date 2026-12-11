import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bdu_store';

  if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    throw new Error('MONGO_URI must be a valid MongoDB connection string');
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      family: 4,
    });
    console.log('✓ MongoDB Connected Successfully');
  } catch (err) {
    console.error('✗ MongoDB Connection Error:', err.message);
    console.error(`Start MongoDB and verify that it is listening at ${mongoUri}`);
    process.exit(1);
  }
};

export default connectDB;
