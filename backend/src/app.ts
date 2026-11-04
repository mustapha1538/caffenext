import express from 'express';
import helmet from 'helmet';
import { pingDatabase } from './config/database.js';
import { sessionMiddleware } from './config/session.js';
import { csrfProtection } from './middleware/csrf.js';
import { authRouter } from './routes/auth.js';
import { requireAuth, requireAdmin } from './middleware/auth.js';
import { HttpError } from './utils/http-error.js';
import { ZodError } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { catalogRouter } from './routes/catalog.js';
import { adminProductsRouter } from './routes/admin-products.js';
import { imageDirectory } from './config/uploads.js';
import { MulterError } from 'multer';
import mongoose from 'mongoose';
import { cartRouter } from './routes/cart.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/uploads', express.static(imageDirectory(), { dotfiles:'deny',index:false,immutable:true,maxAge:'1y' }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 120,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many requests. Try again shortly.' } }));

  app.get('/api/health', async (_req, res) => {
    try {
      await pingDatabase();
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'unavailable', database: 'disconnected' });
    }
  });

  app.use('/api', sessionMiddleware());
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api', csrfProtection());
  app.use('/api/catalog', catalogRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/auth', authRouter());
  app.use('/api/admin', adminProductsRouter);
  app.get('/api/admin/access', requireAuth, requireAdmin, (_req, res) => {
    res.json({ access: 'granted', user: res.locals.user });
  });

  app.use((_req, res) => { res.status(404).json({ error: 'Route not found' }); });
  app.use((error: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof HttpError) { res.status(error.status).json({ error: error.message }); return; }
    if (error instanceof MulterError) { res.status(400).json({error:'Upload up to 6 images, at most 5 MB each. Use the images field only.'}); return; }
    if (error instanceof mongoose.Error.ValidationError) { res.status(400).json({error:'Product validation failed. Check prices, stock, image and variant requirements.'}); return; }
    if (error instanceof ZodError) { res.status(400).json({ error: req.path.startsWith('/api/catalog') ? 'Invalid catalog filters.' : req.path.startsWith('/api/cart') ? 'Invalid cart items or quantities.' : req.path.startsWith('/api/admin') ? 'Check the product fields: name, slug, SKU, category, prices, stock and images.' : 'Invalid input. Check name, email, and password requirements.' }); return; }
    if ((error as { code?: number } | null)?.code === 11000) {
      res.status(409).json({ error: req.path.startsWith('/api/admin') ? 'That SKU or URL slug is already in use. Choose a unique value.' : 'An account with this email already exists.' }); return;
    }
    const status = (error as { status?: number } | null)?.status;
    res.status(status === 400 || status === 413 ? status : 500)
      .json({ error: status === 400 ? 'Invalid JSON' : status === 413 ? 'Request too large' : 'Internal server error' });
  });
  return app;
}
