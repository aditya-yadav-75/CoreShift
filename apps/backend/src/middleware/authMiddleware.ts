import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../utils/prisma.js';
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '../utils/session.js';

export interface AuthenticatedUser {
  userId: number;
  email: string;
  name: string;
  role: string;
  avatarDataUrl: string | null;
  createdAt: Date;
  passwordUpdatedAt: Date | null;
  sessionId: string;
  sessionVersion: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = verifySessionToken(token);
    if (!session) {
      res.status(401).json({
        error: 'Authentication required. Please sign in to continue.',
      });
      return;
    }

    const dbSession = await prisma.userSession.findUnique({
      where: { id: session.sessionId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            avatarDataUrl: true,
            createdAt: true,
            passwordUpdatedAt: true,
            sessionVersion: true,
          },
        },
      },
    });

    if (
      !dbSession ||
      dbSession.revokedAt !== null ||
      dbSession.expiresAt <= new Date() ||
      dbSession.userId !== session.userId ||
      dbSession.user.sessionVersion !== session.sessionVersion
    ) {
      res.status(401).json({
        error: 'Session has expired or been invalidated. Please sign in again.',
      });
      return;
    }

    // Throttle lastActiveAt DB writes to at most once per 60s
    if (Date.now() - dbSession.lastActiveAt.getTime() > 60_000) {
      await prisma.userSession.update({
        where: { id: dbSession.id },
        data: { lastActiveAt: new Date() },
      });
    }

    req.user = {
      userId: dbSession.user.id,
      email: dbSession.user.email,
      name: dbSession.user.name,
      role: dbSession.user.role,
      avatarDataUrl: dbSession.user.avatarDataUrl,
      createdAt: dbSession.user.createdAt,
      passwordUpdatedAt: dbSession.user.passwordUpdatedAt,
      sessionId: dbSession.id,
      sessionVersion: dbSession.user.sessionVersion,
      exp: session.exp,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Authentication required. Please sign in to continue.',
      });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Forbidden: your role does not have permission for this action.',
      });
      return;
    }
    next();
  };
}
