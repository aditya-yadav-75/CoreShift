import { Router } from 'express';
import * as accountsController from '../controllers/accountsController.js';
import * as authController from '../controllers/authController.js';
import * as dashboardController from '../controllers/dashboardController.js';
import * as modulesController from '../controllers/modulesController.js';
import * as parallelRunController from '../controllers/parallelRunController.js';
import * as qaController from '../controllers/qaController.js';
import * as settingsController from '../controllers/settingsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { loginRateLimiter } from '../middleware/rateLimitMiddleware.js';

export const apiRouter = Router();

// Public authentication endpoints (login protected by rate limiting)
apiRouter.post('/auth/login', loginRateLimiter, authController.login);
apiRouter.post('/auth/logout', authController.logout);

// Authenticated profile & user-owned settings/notifications (all valid roles)
apiRouter.get('/auth/me', requireAuth, authController.getMe);

apiRouter.get('/dashboard/overview', requireAuth, dashboardController.getOverview);
apiRouter.get('/dashboard/search', requireAuth, dashboardController.globalSearch);

// Parallel Run: read for all roles, execute/simulate for Migration Architect & QA Lead
apiRouter.get('/parallel-run/batches', requireAuth, parallelRunController.listBatches);
apiRouter.get('/parallel-run/batches/:id', requireAuth, parallelRunController.getBatchDetail);
apiRouter.get('/parallel-run/batches/:id/report', requireAuth, parallelRunController.exportBatchReport);
apiRouter.post(
  '/parallel-run/execute',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT', 'QA_LEAD'),
  parallelRunController.runComparison
);
apiRouter.post(
  '/parallel-run/simulate-single',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT', 'QA_LEAD'),
  parallelRunController.simulateSingle
);

// Accounts & Products: read for all roles, mutate for Migration Architect
apiRouter.get('/accounts/products', requireAuth, accountsController.listProducts);
apiRouter.put(
  '/accounts/products/distributions',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT'),
  accountsController.updateProductDistributions
);
apiRouter.get('/accounts', requireAuth, accountsController.listAccounts);
apiRouter.post(
  '/accounts',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT'),
  accountsController.createSyntheticAccount
);

// Quality Assurance: read for all roles, mutate for Migration Architect & QA Lead
apiRouter.get('/qa', requireAuth, qaController.getQaDashboard);
apiRouter.post(
  '/qa/defects',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT', 'QA_LEAD'),
  qaController.createDefect
);
apiRouter.patch(
  '/qa/defects/:id',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT', 'QA_LEAD'),
  qaController.updateDefect
);
apiRouter.patch(
  '/qa/test-cases/:id',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT', 'QA_LEAD'),
  qaController.updateTestCase
);

// Estimation, Architecture, Docs: read-only analytical endpoints
apiRouter.get('/estimation/cocomo', requireAuth, modulesController.getEstimation);
apiRouter.get('/architecture', requireAuth, modulesController.getArchitecture);
apiRouter.get('/docs', requireAuth, modulesController.getDocumentationList);
apiRouter.get('/docs/:slug', requireAuth, modulesController.getDocumentationDetail);

// Risk Management: read for all roles, mutate for Migration Architect
apiRouter.get('/risks', requireAuth, modulesController.listRisks);
apiRouter.post(
  '/risks',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT'),
  modulesController.createRisk
);
apiRouter.patch(
  '/risks/:id',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT'),
  modulesController.updateRisk
);
apiRouter.patch(
  '/risks/knowledge-capture/:id',
  requireAuth,
  requireRole('MIGRATION_ARCHITECT'),
  modulesController.updateKnowledgeTask
);

// User-owned settings, sessions, and notification centre
apiRouter.get('/settings', requireAuth, settingsController.getAllSettings);
apiRouter.get('/settings/profile', requireAuth, settingsController.getAllSettings);
apiRouter.patch('/settings/profile', requireAuth, settingsController.updateSettingsProfile);
apiRouter.patch('/settings/preferences', requireAuth, settingsController.updateUserPreferences);
apiRouter.post('/settings/change-password', requireAuth, settingsController.changePassword);
apiRouter.post('/settings/logout-all', requireAuth, settingsController.logoutAllSessions);
apiRouter.delete('/settings/sessions/:sessionId', requireAuth, settingsController.revokeSession);

apiRouter.get('/notifications', requireAuth, settingsController.listNotifications);
apiRouter.patch('/notifications/:id/read', requireAuth, settingsController.markNotificationRead);
apiRouter.post('/notifications/read-all', requireAuth, settingsController.markAllNotificationsRead);
