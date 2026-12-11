import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import type { NextFunction, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import {
  emitNotificationIfEnabled,
  ensureUserSettings,
} from '../services/notificationService.js';
import { env } from '../utils/env.js';
import { prisma } from '../utils/prisma.js';
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  createSessionToken,
  getClearCookieOptions,
  getSessionCookieOptions,
} from '../utils/session.js';

const MAX_AVATAR_BYTES = 512 * 1024;
const AVATAR_DATA_URL_REGEX = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(80),
  avatarDataUrl: z
    .string()
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (val === undefined || val === null) return true;
        const match = AVATAR_DATA_URL_REGEX.exec(val);
        if (!match || !match[2]) return false;
        const decodedBytes = Buffer.from(match[2], 'base64').byteLength;
        return decodedBytes > 0 && decodedBytes <= MAX_AVATAR_BYTES;
      },
      {
        message: 'Avatar must be a PNG, JPEG, or WebP image under 512 KB.',
      }
    ),
});

const updatePreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  notifyMigrationComplete: z.boolean().optional(),
  notifyReconciliationMismatch: z.boolean().optional(),
  notifyFailedRegression: z.boolean().optional(),
  notifyCriticalRisk: z.boolean().optional(),
  notifySecurity: z.boolean().optional(),
  notifyProductStatus: z.boolean().optional(),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']).optional(),
  numberFormat: z.enum(['en-IN', 'en-US']).optional(),
  currencyDisplay: z.enum(['INR']).optional(),
  defaultLandingPage: z
    .enum([
      '/',
      '/parallel-run',
      '/accounts',
      '/qa',
      '/architecture',
      '/estimation',
      '/risk-management',
    ])
    .optional(),
  defaultChartRange: z.enum(['weekly', 'monthly', 'waves']).optional(),
  tableRowsPerPage: z.number().int().refine((n) => [10, 15, 25, 50].includes(n), {
    message: 'Rows per page must be 10, 15, 25, or 50.',
  }).optional(),
  confirmDestructiveActions: z.boolean().optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .max(100),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New password and confirmation do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  });

export async function getAllSettings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const [user, settings, sessions, notifications] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user.userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarDataUrl: true,
          createdAt: true,
          passwordUpdatedAt: true,
        },
      }),
      ensureUserSettings(req.user.userId),
      prisma.userSession.findMany({
        where: {
          userId: req.user.userId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { lastActiveAt: 'desc' },
        select: {
          id: true,
          userAgent: true,
          ipAddress: true,
          createdAt: true,
          lastActiveAt: true,
          expiresAt: true,
        },
      }),
      prisma.notificationItem.findMany({
        where: { userId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    res.json({
      profile: user,
      settings,
      activeSessions: sessions.map((s) => ({
        ...s,
        isCurrent: s.id === req.user?.sessionId,
      })),
      notifications,
      sessionSecurity: {
        sessionCookie: `coreshift_session (HTTP-Only, SameSite=${env.cookieSameSite}, ${env.cookieSecure ? 'Secure, ' : ''}HMAC-SHA256)`,
        csrfProtection: 'Double-submit X-CSRF-Token header + Origin validation',
        passwordHashing: 'bcrypt (10 salt rounds)',
        tokenExpiresAt: new Date(req.user.exp).toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSettingsProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const parsed = updateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        name: parsed.name,
        ...(parsed.avatarDataUrl !== undefined
          ? { avatarDataUrl: parsed.avatarDataUrl }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarDataUrl: true,
        createdAt: true,
        passwordUpdatedAt: true,
      },
    });

    res.json({
      message: 'Profile saved to database.',
      profile: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserPreferences(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const parsed = updatePreferencesSchema.parse(req.body);
    await ensureUserSettings(req.user.userId);

    const updated = await prisma.userSettings.update({
      where: { userId: req.user.userId },
      data: parsed,
    });

    res.json({
      message: 'Preferences saved.',
      settings: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const parsed = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });

    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const currentOk = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
    if (!currentOk) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await bcrypt.hash(parsed.newPassword, 10);
    const now = new Date();
    const nextSessionVersion = user.sessionVersion + 1;
    const newSessionId = crypto.randomUUID();

    // Update password, increment sessionVersion, revoke ALL prior sessions, and issue fresh session
    const { token: freshToken, expiresAt } = createSessionToken(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        sessionId: newSessionId,
        sessionVersion: nextSessionVersion,
      },
      true
    );

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newHash,
          passwordUpdatedAt: now,
          sessionVersion: nextSessionVersion,
        },
      }),
      prisma.userSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      }),
      prisma.userSession.create({
        data: {
          id: newSessionId,
          userId: user.id,
          userAgent: String(req.headers['user-agent'] ?? 'CoreShift Client').slice(0, 200),
          ipAddress: String(req.ip || 'unknown').slice(0, 64),
          expiresAt,
        },
      }),
    ]);

    await emitNotificationIfEnabled(user.id, 'SECURITY', {
      title: 'Password Updated',
      message: 'Your password was changed and all prior active sessions were invalidated.',
      severity: 'info',
      targetRoute: '/settings',
    });

    res.cookie(
      SESSION_COOKIE_NAME,
      freshToken,
      getSessionCookieOptions(7 * 24 * 60 * 60 * 1000)
    );

    res.json({
      message: 'Password updated. All previous sessions have been invalidated.',
      passwordUpdatedAt: now.toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function revokeSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const sessionId = String(req.params.sessionId ?? '');
    const target = await prisma.userSession.findUnique({
      where: { id: sessionId },
    });

    if (!target) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }

    if (target.userId !== req.user.userId) {
      res.status(403).json({ error: 'Forbidden: cannot revoke another user session.' });
      return;
    }

    await prisma.userSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });

    res.json({
      message: 'Session revoked.',
      revokedCurrent: sessionId === req.user.sessionId,
    });
  } catch (err) {
    next(err);
  }
}

export async function logoutAllSessions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const now = new Date();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: req.user.userId },
        data: { sessionVersion: { increment: 1 } },
      }),
      prisma.userSession.updateMany({
        where: { userId: req.user.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    const clearOpts = getClearCookieOptions();
    res.clearCookie(SESSION_COOKIE_NAME, clearOpts);
    res.clearCookie(CSRF_COOKIE_NAME, clearOpts);
    res.json({ message: 'All active sessions have been signed out.' });
  } catch (err) {
    next(err);
  }
}

export async function listNotifications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const notifications = await prisma.notificationItem.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    res.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }

    const existing = await prisma.notificationItem.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (existing.userId !== req.user.userId) {
      res.status(403).json({ error: 'Forbidden: cannot access another user notification.' });
      return;
    }

    const updated = await prisma.notificationItem.update({
      where: { id },
      data: { isRead: true },
    });

    res.json({ notification: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    await prisma.notificationItem.updateMany({
      where: { userId: req.user.userId, isRead: false },
      data: { isRead: true },
    });

    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}
