import type { RequestHandler } from 'express';
import { Types } from 'mongoose';
import { User } from '../models/user.js';
import { publicUser } from '../services/auth.js';
import { HttpError } from '../utils/http-error.js';

export const requireAuth: RequestHandler = async (req, res, next) => {
  const id = req.session.userId;
  if (!id || !Types.ObjectId.isValid(id)) throw new HttpError(401, 'Veuillez vous connecter.');
  // Consult the database on every protected request; disabled accounts and role changes take effect immediately.
  const user = await User.findById(id);
  // Signing in is reserved for administrators; an older customer session counts as signed out.
  if (!user || !user.isActive || user.role !== 'admin') throw new HttpError(401, 'Veuillez vous connecter.');
  res.locals.user = publicUser(user);
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== 'admin') throw new HttpError(403, 'Accès réservé aux administrateurs.');
  next();
};
