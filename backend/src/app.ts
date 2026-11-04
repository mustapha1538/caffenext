import express from 'express';
import helmet from 'helmet';
import { pingDatabase } from './config/database.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pingDatabase();
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'disconnected' });
  }
});

app.use((_req, res) => { res.status(404).json({ error: 'Route not found' }); });
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = (error as { status?: number } | null)?.status;
  res.status(status === 400 || status === 413 ? status : 500)
    .json({ error: status === 400 ? 'Invalid JSON' : status === 413 ? 'Request too large' : 'Internal server error' });
});
