import { connectDatabase, disconnectDatabase, pingDatabase } from '../config/database.js';
import { describeDatabaseError } from '../utils/database-error.js';

try {
  await connectDatabase();
  await pingDatabase();
  console.log('MongoDB connection and ping succeeded. No application records were written.');
} catch (error: unknown) {
  console.error(describeDatabaseError(error));
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
