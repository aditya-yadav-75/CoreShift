import crypto from 'node:crypto';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Locate workspace root .env whether invoked from root or apps/backend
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

function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL ?? 'file:./coreshift.db';
  if (raw.startsWith('file:./') || raw.startsWith('file:../')) {
    const dbDir = path.resolve(__dirname, '../../../../database');
    const rel = raw.replace(/^file:/, '');
    return `file:${path.resolve(dbDir, rel)}`;
  }
  return raw;
}

process.env.DATABASE_URL = resolveDatabaseUrl();

const nodeEnv = process.env.NODE_ENV ?? 'development';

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

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv,
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
  sessionSecret: resolveSessionSecret(),
  demoAdminEmail: process.env.DEMO_ADMIN_EMAIL ?? '',
  demoAdminPassword: process.env.DEMO_ADMIN_PASSWORD ?? '',
  demoAdminName: process.env.DEMO_ADMIN_NAME ?? 'Aditya',
};
