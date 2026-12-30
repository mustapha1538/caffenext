import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { csrfToken, login, logout, changePassword } from '../controllers/auth.js';
import { requireAuth } from '../middleware/auth.js';

// Only store administrators sign in. Customers order as guests; there is no public registration.
export function authRouter() {
  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' } });
  router.get('/csrf', csrfToken);
  router.post('/login', limiter, login);
  router.post('/logout', logout);
  router.post('/change-password', requireAuth, changePassword);
  router.get('/me', requireAuth, (_req, res) => { res.json({ user: res.locals.user }); });
  return router;
}
