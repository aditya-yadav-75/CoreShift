import crypto from 'node:crypto';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Locate workspace root .env when running locally (no-op in Render where env vars are injected)
const candidatePaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(__dirname, '../../../../.env'),
];

for (const candidate of candidatePaths) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate });
    break;
  }
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) {
    if (nodeEnv === 'production') {
      throw new Error(
        'DATABASE_URL environment variable must be set in production (e.g. Render PostgreSQL URL).'
      );
    }
    const dbDir = path.resolve(__dirname, '../../../../database');
    return `file:${path.resolve(dbDir, 'coreshift.db')}`;
  }
  if (raw.startsWith('file:./') || raw.startsWith('file:../')) {
    if (nodeEnv === 'production') {
      throw new Error('SQLite file DATABASE_URL is not supported in production.');
    }
    const dbDir = path.resolve(__dirname, '../../../../database');
    const rel = raw.replace(/^file:/, '');
    return `file:${path.resolve(dbDir, rel)}`;
  }
  return raw;
}

process.env.DATABASE_URL = resolveDatabaseUrl();

export function normalizeOrigin(rawOrigin: string): string {
  const trimmed = rawOrigin.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed;
  }
}

export function parseAllowedOrigins(raw: string | undefined): string[] {
  const trimmed = raw?.trim();
  if (!trimmed) {
    if (nodeEnv === 'production') {
      throw new Error(
        'FRONTEND_ORIGIN environment variable must be set in production (e.g. https://your-site.onrender.com).'
      );
    }
    return ['http://localhost:5173'];
  }

  const origins = trimmed
    .split(',')
    .map(normalizeOrigin)
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    throw new Error('FRONTEND_ORIGIN did not contain any valid origin.');
  }

  return Array.from(new Set(origins));
}

function resolveSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (nodeEnv === 'production') {
    throw new Error('SESSION_SECRET environment variable must be set in production.');
  }
  // Ephemeral secret in dev/test when .env is absent so no static secret is committed
  return crypto.randomBytes(32).toString('hex');
}

export type CookieSameSiteMode = 'lax' | 'strict' | 'none';

function resolveCookieConfig(origins: string[]): {
  cookieSecure: boolean;
  cookieSameSite: CookieSameSiteMode;
} {
  const explicitSecure = process.env.COOKIE_SECURE?.trim().toLowerCase();
  const hasHttpsOrigin = origins.some((o) => o.startsWith('https://'));
  const cookieSecure =
    explicitSecure === 'true'
      ? true
      : explicitSecure === 'false'
        ? false
        : nodeEnv === 'production' || hasHttpsOrigin;

  const explicitSameSite = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  let cookieSameSite: CookieSameSiteMode;
  if (
    explicitSameSite === 'lax' ||
    explicitSameSite === 'strict' ||
    explicitSameSite === 'none'
  ) {
    cookieSameSite = explicitSameSite;
  } else {
    // Separate Render Static Site & Web Service domains are cross-site and require SameSite=None; Secure
    cookieSameSite = nodeEnv === 'production' && cookieSecure ? 'none' : 'lax';
  }

  if (cookieSameSite === 'none' && !cookieSecure) {
    throw new Error('COOKIE_SAME_SITE="none" requires COOKIE_SECURE=true over HTTPS.');
  }

  return { cookieSecure, cookieSameSite };
}

const frontendOrigins = parseAllowedOrigins(process.env.FRONTEND_ORIGIN);
const { cookieSecure, cookieSameSite } = resolveCookieConfig(frontendOrigins);

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv,
  frontendOrigin: frontendOrigins[0]!,
  frontendOrigins,
  databaseUrl: process.env.DATABASE_URL,
  sessionSecret: resolveSessionSecret(),
  cookieSecure,
  cookieSameSite,
  demoAdminEmail: process.env.DEMO_ADMIN_EMAIL ?? '',
  demoAdminPassword: process.env.DEMO_ADMIN_PASSWORD ?? '',
  demoAdminName: process.env.DEMO_ADMIN_NAME ?? 'Aditya',
};
