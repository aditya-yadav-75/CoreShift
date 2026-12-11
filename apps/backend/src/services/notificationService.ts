import { prisma } from '../utils/prisma.js';

export type NotificationCategory =
  | 'MIGRATION_COMPLETE'
  | 'RECONCILIATION_MISMATCH'
  | 'FAILED_REGRESSION'
  | 'CRITICAL_RISK'
  | 'SECURITY'
  | 'PRODUCT_STATUS';

export async function ensureUserSettings(userId: number) {
  return prisma.userSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      theme: 'system',
      dateFormat: 'DD/MM/YYYY',
      numberFormat: 'en-IN',
      currencyDisplay: 'INR',
      defaultLandingPage: '/',
      defaultChartRange: 'weekly',
      tableRowsPerPage: 15,
      confirmDestructiveActions: true,
    },
  });
}

function isCategoryEnabled(
  settings: Awaited<ReturnType<typeof ensureUserSettings>>,
  category: NotificationCategory
): boolean {
  switch (category) {
    case 'MIGRATION_COMPLETE':
      return settings.notifyMigrationComplete;
    case 'RECONCILIATION_MISMATCH':
      return settings.notifyReconciliationMismatch;
    case 'FAILED_REGRESSION':
      return settings.notifyFailedRegression;
    case 'CRITICAL_RISK':
      return settings.notifyCriticalRisk;
    case 'SECURITY':
      return settings.notifySecurity;
    case 'PRODUCT_STATUS':
      return settings.notifyProductStatus;
  }
}

export async function emitNotificationIfEnabled(
  userId: number,
  category: NotificationCategory,
  payload: {
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'critical' | 'success';
    targetRoute: string;
  }
) {
  const settings = await ensureUserSettings(userId);
  if (!isCategoryEnabled(settings, category)) {
    return null;
  }

  return prisma.notificationItem.create({
    data: {
      userId,
      category,
      title: payload.title,
      message: payload.message,
      severity: payload.severity,
      targetRoute: payload.targetRoute,
      isRead: false,
    },
  });
}
