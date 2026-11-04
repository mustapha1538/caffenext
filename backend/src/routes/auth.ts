import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { csrfToken, register, login, logout } from '../controllers/auth.js';
import { requireAuth } from '../middleware/auth.js';

export function authRouter() {
  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' } });
  router.get('/csrf', csrfToken);
  router.post('/register', limiter, register);
  router.post('/login', limiter, login);
  router.post('/logout', logout);
  router.get('/me', requireAuth, (_req, res) => { res.json({ user: res.locals.user }); });
  return router;
}
