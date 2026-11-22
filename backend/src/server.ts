import { createApp } from './app.js';
import { User } from './models/user.js';
import { ensureCatalogIndexes } from './config/catalog-indexes.js';
import {ensureOrderIndexes} from './config/order-indexes.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getPort } from './config/env.js';
import { describeDatabaseError } from './utils/database-error.js';

try {
  const port = getPort();
  await connectDatabase();
  await User.createIndexes();
  await ensureCatalogIndexes();
  await ensureOrderIndexes();
  const app = createApp();
  const server = app.listen(port, '127.0.0.1', () => {
    console.log(`MACHINEXT API listening at http://127.0.0.1:${port}`);
  });
  server.on('error', () => {
    console.error('HTTP server failed to start. Check whether PORT is already in use.');
    void disconnectDatabase().finally(() => { process.exitCode = 1; });
  });
  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => process.exit(1), 10000);
    deadline.unref();
    server.close(() => {
      void disconnectDatabase().finally(() => { clearTimeout(deadline); });
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error: unknown) {
  console.error(describeDatabaseError(error));
  await disconnectDatabase();
  process.exitCode = 1;
}
