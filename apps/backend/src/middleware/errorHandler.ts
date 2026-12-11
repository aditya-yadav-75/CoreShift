import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    console.error('[CoreShift Prisma Error]', err.code, err.message);
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'A record with the provided unique identifier already exists.' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Requested record was not found.' });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({ error: 'Invalid reference to a related record.' });
      return;
    }
    res.status(500).json({ error: 'A database processing error occurred.' });
    return;
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    console.error('[CoreShift Prisma Validation Error]', err.message);
    res.status(400).json({ error: 'Invalid data supplied for database operation.' });
    return;
  }

  console.error('[CoreShift API Error]', err);
  res.status(500).json({
    error: 'An unexpected server error occurred.',
  });
}
