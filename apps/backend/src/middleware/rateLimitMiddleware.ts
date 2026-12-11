import type { NextFunction, Request, Response } from 'express';

interface AttemptBucket {
  timestamps: number[];
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP_EMAIL = 8;
const MAX_PER_IP = 25;

const ipEmailBuckets = new Map<string, AttemptBucket>();
const ipBuckets = new Map<string, AttemptBucket>();

function prune(timestamps: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  return timestamps.filter((t) => t > cutoff);
}

function getClientIp(req: Request): string {
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

function getEmailKey(req: Request): string {
  const raw =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  return raw || 'unknown';
}

export function loginRateLimiter(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const now = Date.now();
  const ip = getClientIp(req);
  const ipEmailKey = `${ip}:${getEmailKey(req)}`;

  const ipTimes = prune(ipBuckets.get(ip)?.timestamps ?? [], now);
  const pairTimes = prune(ipEmailBuckets.get(ipEmailKey)?.timestamps ?? [], now);

  if (ipTimes.length >= MAX_PER_IP || pairTimes.length >= MAX_PER_IP_EMAIL) {
    const oldest = Math.min(
      ipTimes[0] ?? now,
      pairTimes[0] ?? now
    );
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: 'Too many login attempts. Please wait before trying again.',
    });
    return;
  }

  ipTimes.push(now);
  pairTimes.push(now);
  ipBuckets.set(ip, { timestamps: ipTimes });
  ipEmailBuckets.set(ipEmailKey, { timestamps: pairTimes });

  next();
}

/** Clear IP+email attempt counter after successful authentication. */
export function clearLoginAttempts(req: Request): void {
  const ip = getClientIp(req);
  const ipEmailKey = `${ip}:${getEmailKey(req)}`;
  ipEmailBuckets.delete(ipEmailKey);
}

/** Reset all rate-limit buckets (used by automated tests). */
export function resetLoginRateLimiter(): void {
  ipEmailBuckets.clear();
  ipBuckets.clear();
}
