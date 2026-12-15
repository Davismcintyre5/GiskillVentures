import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import jwt from 'jsonwebtoken';
import env, { corsOrigins } from './env.js';
import { getRedis } from './redis.js';
import logger from '../utils/logger.js';
import User from '../models/User.js';
import { SOCKET_ROOMS } from '../utils/constants.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigins,
      credentials: true,
    },
    path: '/socket.io',
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));
      const payload = jwt.verify(token, env.JWT_SECRET);
      if (typeof payload !== 'object' || !payload.sub) {
        return next(new Error('Unauthorized'));
      }
      const user = await User.findById(payload.sub).select('_id isActive').lean();
      if (!user || !user.isActive) return next(new Error('Unauthorized'));
      socket.data.userId = String(user._id);
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(SOCKET_ROOMS.user(socket.data.userId));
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