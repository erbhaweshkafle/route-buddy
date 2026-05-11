import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

mongoose.set('strictQuery', true);

export async function connectMongo(): Promise<typeof mongoose> {
  mongoose.connection.on('error', (err) => logger.error('[mongo] connection error', { err }));
  mongoose.connection.on('disconnected', () => logger.warn('[mongo] disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('[mongo] reconnected'));

  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 5_000,
  });
  logger.info('[mongo] connected');
  return mongoose;
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect();
}

export async function isMongoHealthy(): Promise<boolean> {
  // 1 = connected
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await mongoose.connection.db?.admin().ping();
    return true;
  } catch {
    return false;
  }
}
