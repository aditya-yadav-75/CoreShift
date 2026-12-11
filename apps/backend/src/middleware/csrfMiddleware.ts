import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../utils/env.js';
import { CSRF_COOKIE_NAME } from '../utils/session.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const EXEMPT_PATHS = new Set(['/api/auth/login']);

/**
 * Validates Origin/Referer and double-submit CSRF token header on state-changing routes.
 */
export function csrfProtection(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!MUTATING_METHODS.has(req.method) || EXEMPT_PATHS.has(req.path)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin && origin !== env.frontendOrigin) {
    res.status(403).json({ error: 'CSRF check failed: disallowed origin.' });
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.headers['x-csrf-token'] as string | undefined;

  if (!cookieToken || !headerToken) {
    res.status(403).json({ error: 'CSRF token missing.' });
    return;
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(403).json({ error: 'CSRF token mismatch.' });
    return;
  }

  next();
}
