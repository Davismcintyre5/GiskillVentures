import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import env, { corsOrigins } from './env.js';
import { getRedis } from './redis.js';
import logger from '../utils/logger.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigins,
      credentials: true,
    },
    path: '/socket.io',
  });

  if (env.REDIS_ENABLED) {
    const pub = getRedis().duplicate();
    const sub = getRedis().duplicate();
    io.adapter(createAdapter(pub, sub));
    logger.info('Socket.io Redis adapter attached');
  } else {
    logger.warn('Socket.io using in-memory adapter (dev only)');
  }

  return io;
};

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};