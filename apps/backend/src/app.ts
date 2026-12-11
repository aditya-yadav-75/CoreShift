import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { HttpError, errorHandler } from './middleware/errorHandler.js';
import { apiRouter } from './routes/apiRoutes.js';
import { env } from './utils/env.js';
import { prisma } from './utils/prisma.js';

export function createApp() {
  const app = express();

  // Render terminates TLS at its proxy and forwards client IPs via X-Forwarded-For
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.trim().replace(/\/+$/, '');
        if (env.frontendOrigins.includes(normalized)) {
          callback(null, true);
          return;
        }
        callback(new HttpError(403, 'CORS policy: disallowed origin.'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'coreshift-backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ready',
        service: 'coreshift-backend',
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: 'unhealthy',
        service: 'coreshift-backend',
        database: 'disconnected',
      });
    }
  });

  app.use(csrfProtection);
  app.use('/api', apiRouter);
  app.use(errorHandler);

  return app;
}
