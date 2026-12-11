import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { ensureUserSettings } from '../services/notificationService.js';
import { env } from '../utils/env.js';
import { prisma } from '../utils/prisma.js';
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  createSessionToken,
  generateCsrfToken,
  verifySessionToken,
} from '../utils/session.js';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().optional().default(false),
});

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const email = parsed.email.toLowerCase();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordValid = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const sessionId = crypto.randomUUID();
    const { token: sessionToken, expiresAt } = createSessionToken(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        sessionId,
        sessionVersion: user.sessionVersion,
      },
      parsed.rememberMe
    );

    await prisma.userSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        userAgent: String(req.headers['user-agent'] ?? 'CoreShift Client').slice(0, 200),
        ipAddress: String(req.ip ?? '127.0.0.1').slice(0, 64),
        expiresAt,
      },
    });

    const settings = await ensureUserSettings(user.id);
    const csrfToken = generateCsrfToken();

    const maxAgeMs = parsed.rememberMe
      ? 7 * 24 * 60 * 60 * 1000
      : 8 * 60 * 60 * 1000;
    const isProd = env.nodeEnv === 'production';

    res.cookie(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: maxAgeMs,
    });

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: maxAgeMs,
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarDataUrl: user.avatarDataUrl,
        createdAt: user.createdAt,
        passwordUpdatedAt: user.passwordUpdatedAt,
      },
      settings,
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const parsed = verifySessionToken(token);
    if (parsed?.sessionId) {
      await prisma.userSession.updateMany({
        where: { id: parsed.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
    res.json({ message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const csrfToken =
      (req.cookies?.[CSRF_COOKIE_NAME] as string | undefined) ?? generateCsrfToken();

    if (!req.cookies?.[CSRF_COOKIE_NAME]) {
      res.cookie(CSRF_COOKIE_NAME, csrfToken, {
        httpOnly: false,
        sameSite: 'lax',
        secure: env.nodeEnv === 'production',
        path: '/',
      });
    }

    const settings = await ensureUserSettings(req.user.userId);

    res.json({
      user: {
        id: req.user.userId,
        email: req.user.email,
        name: req.user.name,
        role: req.user.role,
        avatarDataUrl: req.user.avatarDataUrl,
        createdAt: req.user.createdAt,
        passwordUpdatedAt: req.user.passwordUpdatedAt,
      },
      settings,
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
}
