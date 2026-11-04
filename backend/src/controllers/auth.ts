import type { Request, Response } from 'express';
import { registrationSchema, loginSchema } from '../validators/auth.js';
import { createCustomer, verifyCredentials, publicUser } from '../services/auth.js';
import { newCsrfToken } from '../middleware/csrf.js';
import { sessionCookieName, sessionCookieOptions } from '../config/session.js';
import { HttpError } from '../utils/http-error.js';

async function establishSession(req: Request, userId: string) {
  await new Promise<void>((resolve, reject) => req.session.regenerate(error => error ? reject(error) : resolve()));
  req.session.userId = userId;
  req.session.csrfToken = newCsrfToken();
  await new Promise<void>((resolve, reject) => req.session.save(error => error ? reject(error) : resolve()));
  return req.session.csrfToken;
}

export function csrfToken(req: Request, res: Response) {
  req.session.csrfToken ??= newCsrfToken();
  res.json({ csrfToken: req.session.csrfToken });
}

export async function register(req: Request, res: Response) {
  const input = registrationSchema.parse(req.body);
  const user = await createCustomer(input);
  const csrfToken = await establishSession(req, user._id.toString());
  res.status(201).json({ user: publicUser(user), csrfToken });
}

export async function login(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const user = await verifyCredentials(input.email, input.password);
  if (!user) throw new HttpError(401, 'Invalid email or password.');
  const csrfToken = await establishSession(req, user._id.toString());
  res.json({ user: publicUser(user), csrfToken });
}

export async function logout(req: Request, res: Response) {
  await new Promise<void>((resolve, reject) => req.session.destroy(error => error ? reject(error) : resolve()));
  res.clearCookie(sessionCookieName, sessionCookieOptions()).sendStatus(204);
}
