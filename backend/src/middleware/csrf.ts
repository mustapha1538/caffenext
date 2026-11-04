import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error.js';

export function newCsrfToken() { return randomBytes(32).toString('hex'); }

export function csrfProtection(): RequestHandler {
  const frontendOrigin = new URL(process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173').origin;
  const apiOrigin = new URL(process.env.API_ORIGIN ?? 'http://127.0.0.1:4000').origin;
  if (process.env.NODE_ENV === 'production' && (!frontendOrigin.startsWith('https://') || !apiOrigin.startsWith('https://'))) {
    throw new Error('Production frontend and API origins must use HTTPS.');
  }
  const allowed = new Set([frontendOrigin, apiOrigin]);
  return (req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) { next(); return; }
    const origin = req.get('origin');
    if (origin && !allowed.has(origin)) { next(new HttpError(403, 'Origin is not allowed.')); return; }
    if (!req.is('application/json')) { next(new HttpError(415, 'Use application/json.')); return; }
    const supplied = req.get('x-csrf-token');
    const expected = req.session.csrfToken;
    if (!supplied || !expected || !/^[a-f0-9]{64}$/.test(supplied) ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
      next(new HttpError(403, 'Invalid CSRF token.')); return;
    }
    next();
  };
}
