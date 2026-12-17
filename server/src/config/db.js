import mongoose from 'mongoose';

/**
 * Connects to MongoDB using MONGO_URI from environment variables.
 */
export async function connectDB() {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[DB ERROR] Connection failed: ${error.message}`);
    process.exit(1);
  }
}
