import { PrismaClient } from '@prisma/client';
import './env.js';

declare global {
  // eslint-disable-next-line no-var
  var __coreshiftPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__coreshiftPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__coreshiftPrisma = prisma;
}

/**
 * Safely convert a BigInt paisa value to a JS number for JSON responses.
 * Exact up to Number.MAX_SAFE_INTEGER (~90 lakh crore INR).
 */
export function paiseToNumber(value: bigint): number {
  return Number(value);
}
