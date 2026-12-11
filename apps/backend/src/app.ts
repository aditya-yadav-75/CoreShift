import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRouter } from './routes/apiRoutes.js';
import { env } from './utils/env.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.frontendOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'coreshift-backend' });
  });

  app.use(csrfProtection);
  app.use('/api', apiRouter);
  app.use(errorHandler);

  return app;
}
