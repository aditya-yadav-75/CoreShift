import { Router } from 'express';
import * as accountsController from '../controllers/accountsController.js';
import * as authController from '../controllers/authController.js';
import * as dashboardController from '../controllers/dashboardController.js';
import * as modulesController from '../controllers/modulesController.js';
import * as parallelRunController from '../controllers/parallelRunController.js';
import * as qaController from '../controllers/qaController.js';
import * as settingsController from '../controllers/settingsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export const apiRouter = Router();

// Public authentication endpoints
apiRouter.post('/auth/login', authController.login);
apiRouter.post('/auth/logout', authController.logout);

// Protected endpoints
apiRouter.get('/auth/me', requireAuth, authController.getMe);

apiRouter.get('/dashboard/overview', requireAuth, dashboardController.getOverview);
apiRouter.get('/dashboard/search', requireAuth, dashboardController.globalSearch);

apiRouter.get('/parallel-run/batches', requireAuth, parallelRunController.listBatches);
apiRouter.get('/parallel-run/batches/:id', requireAuth, parallelRunController.getBatchDetail);
apiRouter.get('/parallel-run/batches/:id/report', requireAuth, parallelRunController.exportBatchReport);
apiRouter.post('/parallel-run/execute', requireAuth, parallelRunController.runComparison);
apiRouter.post('/parallel-run/simulate-single', requireAuth, parallelRunController.simulateSingle);

apiRouter.get('/accounts/products', requireAuth, accountsController.listProducts);
apiRouter.put('/accounts/products/distributions', requireAuth, accountsController.updateProductDistributions);
apiRouter.get('/accounts', requireAuth, accountsController.listAccounts);
apiRouter.post('/accounts', requireAuth, accountsController.createSyntheticAccount);

apiRouter.get('/qa', requireAuth, qaController.getQaDashboard);
apiRouter.post('/qa/defects', requireAuth, qaController.createDefect);
apiRouter.patch('/qa/defects/:id', requireAuth, qaController.updateDefect);
apiRouter.patch('/qa/test-cases/:id', requireAuth, qaController.updateTestCase);

apiRouter.get('/estimation/cocomo', requireAuth, modulesController.getEstimation);
apiRouter.get('/risks', requireAuth, modulesController.listRisks);
apiRouter.post('/risks', requireAuth, modulesController.createRisk);
apiRouter.patch('/risks/:id', requireAuth, modulesController.updateRisk);
apiRouter.patch('/risks/knowledge-capture/:id', requireAuth, modulesController.updateKnowledgeTask);

apiRouter.get('/architecture', requireAuth, modulesController.getArchitecture);
apiRouter.get('/docs', requireAuth, modulesController.getDocumentationList);
apiRouter.get('/docs/:slug', requireAuth, modulesController.getDocumentationDetail);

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
