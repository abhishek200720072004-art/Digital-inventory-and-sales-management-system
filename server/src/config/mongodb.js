import mongoose from 'mongoose';

/**
 * Connects the Express backend to MongoDB (local or MongoDB Atlas) using MONGODB_URI.
 */
export async function connectMongoDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

export const connectDatabase = connectMongoDB;
