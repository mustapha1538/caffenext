import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';

declare module 'express-session' {
  interface SessionData { userId?: string; csrfToken?: string }
}

export const sessionCookieName = 'caffenext.sid';
export const sessionCookieOptions = () => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/',
});

export function sessionMiddleware() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 64 || /YOUR_|CHANGE_ME/.test(secret)) {
    throw new Error('Set SESSION_SECRET to at least 64 randomly generated characters in backend/.env.');
  }
  return session({
    name: sessionCookieName,
    secret,
    store: MongoStore.create({ client: mongoose.connection.getClient(), dbName: mongoose.connection.name,
      collectionName: 'sessions', ttl: 60 * 60 * 8, autoRemove: 'native' }),
    resave: false, saveUninitialized: false,
    cookie: { ...sessionCookieOptions(), maxAge: 8 * 60 * 60 * 1000 },
  });
}
