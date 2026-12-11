import crypto from 'node:crypto';
import { env } from './env.js';

export interface SessionPayload {
  userId: number;
  email: string;
  name: string;
  role: string;
  sessionId: string;
  sessionVersion: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'coreshift_session';
export const CSRF_COOKIE_NAME = 'coreshift_csrf';

export interface CookieAttributes {
  httpOnly: boolean;
  sameSite: 'lax' | 'strict' | 'none';
  secure: boolean;
  path: '/';
  maxAge?: number;
}

export function getSessionCookieOptions(maxAgeMs: number): CookieAttributes {
  return {
    httpOnly: true,
    sameSite: env.cookieSameSite,
    secure: env.cookieSecure,
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function getCsrfCookieOptions(maxAgeMs?: number): CookieAttributes {
  return {
    httpOnly: false,
    sameSite: env.cookieSameSite,
    secure: env.cookieSecure,
    path: '/',
    ...(typeof maxAgeMs === 'number' ? { maxAge: maxAgeMs } : {}),
  };
}

export function getClearCookieOptions(): {
  sameSite: 'lax' | 'strict' | 'none';
  secure: boolean;
  path: '/';
} {
  return {
    sameSite: env.cookieSameSite,
    secure: env.cookieSecure,
    path: '/',
  };
}

function signHmac(data: string): string {
  return crypto
    .createHmac('sha256', env.sessionSecret)
    .update(data)
    .digest('base64url');
}

export function createSessionToken(
  user: Omit<SessionPayload, 'exp'>,
  rememberMe: boolean
): { token: string; expiresAt: Date } {
  const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 8 * 60 * 60 * 1000;
  const exp = Date.now() + ttlMs;
  const payload: SessionPayload = {
    ...user,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signHmac(encoded);
  return {
    token: `${encoded}.${signature}`,
    expiresAt: new Date(exp),
  };
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) {
    return null;
  }
  const [encoded, providedSig] = token.split('.');
  if (!encoded || !providedSig) {
    return null;
  }
  const expectedSig = signHmac(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp ||
      !parsed.sessionId ||
      typeof parsed.sessionVersion !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}
