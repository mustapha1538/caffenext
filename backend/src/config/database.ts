import mongoose from 'mongoose';
import { getMongoUri } from './env.js';

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(getMongoUri(), {
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 15000,
    maxPoolSize: 10,
    autoIndex: false,
    autoCreate: false,
  });
}

export async function pingDatabase(): Promise<void> {
  if (!mongoose.connection.db) throw new Error('Database is disconnected.');
  await mongoose.connection.db.command({ ping: 1 });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
