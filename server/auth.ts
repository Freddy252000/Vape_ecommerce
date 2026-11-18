import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config';
import { HttpError } from './http';
import type { DB } from './db';
import type { Role } from '../src/types';

export interface AuthUser { id: string; role: Role; email: string; name: string }

declare module 'express-serve-static-core' {
  interface Request { user?: AuthUser }
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const checkPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export function signToken(u: { id: string; role: Role }) {
  return jwt.sign({ sub: u.id, role: u.role }, config.jwtSecret, { expiresIn: config.jwtTtl } as jwt.SignOptions);
}

/**
 * Reads the Bearer token if present. The user (and role) are re-read from the database on every
 * request, so demoting an admin or deleting an account takes effect immediately.
 */
export function authenticate(db: DB) {
  const find = db.prepare('SELECT id, role, email, name FROM users WHERE id = ?');
  return (req: Request, _res: Response, next: NextFunction) => {
    const h = req.headers.authorization;
    if (h?.startsWith('Bearer ')) {
      try {
        const payload = jwt.verify(h.slice(7), config.jwtSecret) as { sub: string };
        const u = find.get(payload.sub) as AuthUser | undefined;
        if (u) req.user = u;
      } catch { /* invalid or expired token: treat as signed out */ }
    }
    next();
  };
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new HttpError(401, 'Please sign in to continue.'));
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new HttpError(401, 'Please sign in to continue.'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Admin access only.'));
  next();
}
