import rateLimit from 'express-rate-limit';
import env from '../../config/env.js';

const build = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

export const authLimiter = build(15, env.RATE_LIMIT_AUTH, 'Too many auth attempts, try again later');

export const publicLimiter = build(1, env.RATE_LIMIT_PUBLIC, 'Too many requests, try again later');

export const apiLimiter = build(1, env.RATE_LIMIT_API, 'Too many requests, try again later');