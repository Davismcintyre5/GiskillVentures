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
const TRUSTED_PROXY_RANGES = [
  'loopback',
  'uniquelocal',
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

let server;
let shuttingDown = false;

const buildRootPayload = () => ({
  success: true,
  message: 'API',
  version: env.APP_VERSION,
  environment: env.NODE_ENV,
  docs: `${env.API_URL}/api`,
  timestamp: new Date().toISOString(),
});

const buildApiPayload = () => ({
  success: true,
  message: 'API',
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
  app.set('trust proxy', TRUSTED_PROXY_RANGES);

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