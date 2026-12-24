import { createHash, randomBytes } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config';
import type { Queryable } from '../db';

export const SESSION_COOKIE = 'sid';

export interface SessionUser {
  id: number;
  email: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: SessionUser | null;
  }
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function cookieOptions() {
  return {
    httpOnly: true,
    // Render terminates TLS at its proxy; with trust proxy set, req.secure is true and the cookie is sent.
    secure: config.isProd,
    sameSite: 'lax' as const,
    signed: true,
    path: '/',
    maxAge: config.sessionDays * 24 * 60 * 60 * 1000,
  };
}

/** Stores a new session and returns its raw token; send it with setSessionCookie once committed. */
export async function createSession(db: Queryable, userId: number): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.query(
    `INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`,
    [hashToken(token), userId, config.sessionDays],
  );
  return token;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, cookieOptions());
}

export async function destroySession(db: Queryable, req: Request, res: Response): Promise<void> {
  const token = req.signedCookies?.[SESSION_COOKIE];
  if (typeof token === 'string') await db.query('DELETE FROM sessions WHERE id = $1', [hashToken(token)]);
  const { maxAge: _maxAge, ...opts } = cookieOptions();
  res.clearCookie(SESSION_COOKIE, opts);
}

/** Attaches req.user when a valid, unexpired session cookie is present. */
export function loadUser(db: Queryable) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    req.user = null;
    const token = req.signedCookies?.[SESSION_COOKIE];
    if (typeof token === 'string' && token) {
      const r = await db.query<SessionUser>(
        `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.id = $1 AND s.expires_at > now()`,
        [hashToken(token)],
      );
      req.user = r.rows[0] ?? null;
    }
    next();
  };
}

export function requireUser(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'not_authenticated' });
    return;
  }
  next();
}
