import './scripts/dnsSet.js';

import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';

import env, { isProd } from './config/env.js';
import { connectDB, disconnectDB, getDBStatus } from './config/db.js';
import { getRedisStatus, closeRedis } from './config/redis.js';
import { loadAdminConfig } from './config/adminConfig.js';
import { initSocket } from './config/socket.js';
import { startKeepAlive, stopKeepAlive } from './config/keepAlive.js';
import { registerSchedulers } from './schedulers/index.js';

import requestId from './middleware/global/requestId.js';
import requestLogger from './middleware/global/requestLogger.js';
import helmetMiddleware from './middleware/global/helmet.js';
import corsMiddleware from './middleware/global/cors.js';
import { errorHandler, notFound } from './middleware/global/errorHandler.js';

import routes from './routes/index.js';
import logger from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 15000;

let server;
let shuttingDown = false;

const buildRootPayload = () => ({
  success: true,
  message: 'School System API',
  version: env.APP_VERSION,
  environment: env.NODE_ENV,
  docs: `${env.API_URL}/api`,
  timestamp: new Date().toISOString(),
});

const buildApiPayload = () => ({
  success: true,
  message: 'School System API',
  version: env.APP_VERSION,
  endpoints: {
    auth: '/api/auth',
    public: '/api/public',
    school: '/api/school',
    teacher: '/api/teacher',
    student: '/api/student',
    webhooks: '/api/webhooks',
    health: '/health',
  },
  timestamp: new Date().toISOString(),
});

const buildHealthPayload = () => ({
  success: true,
  message: 'OK',
  uptimeSeconds: Math.floor(process.uptime()),
  version: env.APP_VERSION,
  environment: env.NODE_ENV,
  connections: {
    mongo: getDBStatus(),
    redis: getRedisStatus(),
  },
  memory: {
    rssMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    heapUsedMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
  },
  timestamp: new Date().toISOString(),
});

const buildApp = () => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestId);
  app.use(requestLogger);
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, res, buf) => {
        req.rawBody = buf.toString();
      },
    }),
  );
  app.use(cookieParser());

  app.get('/', (req, res) => res.status(200).json(buildRootPayload()));
  app.get('/api', (req, res) => res.status(200).json(buildApiPayload()));
  app.get('/health', (req, res) => res.status(200).json(buildHealthPayload()));

  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const startServer = async () => {
  try {
    logger.info({ env: env.NODE_ENV, port: env.PORT }, 'Starting server');

    await connectDB();
    await loadAdminConfig();
    logger.info('Admin config loaded');

    const app = buildApp();

    server = http.createServer(app);
    initSocket(server);
    logger.info('Socket.io initialized');

    registerSchedulers();

    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(env.PORT, () => {
        server.off('error', reject);
        resolve();
      });
    });

    logger.info(
      { port: env.PORT, url: env.API_URL },
      `Server listening on port ${env.PORT}`,
    );

    startKeepAlive();
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  if (shuttingDown) {
    logger.warn({ signal }, 'Shutdown already in progress');
    return;
  }
  shuttingDown = true;

  logger.info({ signal }, 'Shutdown initiated');

  const forceExitTimer = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  try {
    stopKeepAlive();

    if (server) {
      await new Promise((resolve) => {
        server.close(() => {
          logger.info('HTTP server closed');
          resolve();
        });
      });
    }

    await closeRedis();
    await disconnectDB();

    clearTimeout(forceExitTimer);
    logger.info('Graceful shutdown complete');
    process.exit(0);
  } catch (err) {
    logger.error({ err }, 'Error during shutdown');
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception');
  if (isProd) shutdown('uncaughtException');
});

startServer();