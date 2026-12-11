import { PrismaClient } from '@prisma/client';
import './env.js';

declare global {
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
 * Serialize a BigInt paisa value as an exact decimal string for JSON responses.
 * Prevents IEEE-754 precision loss for arbitrarily large monetary balances.
 */
export function serializePaise(value: bigint): string {
  return value.toString();
}
