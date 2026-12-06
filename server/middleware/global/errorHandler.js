import mongoose from 'mongoose';
import { isDev } from '../../config/env.js';
import ApiError from '../../utils/apiError.js';
import logger from '../../utils/logger.js';

export const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate entry';
    details = err.keyValue ? Object.keys(err.keyValue) : null;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  if (statusCode >= 500) {
    logger.error({ err, reqId: req.id, url: req.originalUrl }, 'Unhandled error');
  } else {
    logger.warn(
      { reqId: req.id, url: req.originalUrl, statusCode, message },
      'Request error',
    );
  }

  const body = { success: false, message };
  if (details) body.details = details;
  if (isDev && statusCode >= 500) body.stack = err.stack;

  res.status(statusCode).json(body);
};