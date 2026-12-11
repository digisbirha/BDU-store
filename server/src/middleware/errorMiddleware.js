import logger from '../utils/logger.js';

const statusFromError = (error) => {
  if (!error || typeof error !== 'object') return 500;
  if (error.name === 'ValidationError' || error.name === 'CastError') return 400;
  if (error.code === 11000 || error.code === 11001) return 409;
  if (error.name === 'MongoServerError' && error.code >= 10000) return 500;
  if (error.statusCode || error.status) return Number(error.statusCode || error.status);
  return 500;
};

const messageFromError = (error, status) => {
  if (!error || typeof error !== 'object') return 'Request failed.';

  if (error.name === 'ValidationError') {
    const values = Object.values(error.errors || {});
    const combined = values.map((entry) => entry?.message).filter(Boolean).join(' ');
    if (combined) return combined;
  }

  if (error.code === 11000 || error.code === 11001) {
    return 'A record with the provided unique value already exists.';
  }

  if (typeof error.message === 'string' && error.message.trim()) {
    const trimmed = error.message.trim();
    if (status < 500 && trimmed !== 'Unexpected error' && trimmed !== 'Error') {
      return trimmed;
    }
  }

  if (status >= 500) return 'An unexpected server error occurred. Please try again later.';

  return 'Request failed.';
};

export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = statusFromError(err);
  const safeStatus = Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
  const message = messageFromError(err, safeStatus);

  logger.error(`${req.method} ${req.originalUrl} failed`, {
    status: safeStatus,
    message,
    name: err?.name,
    code: err?.code,
  });

  res.status(safeStatus).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && err?.stack ? { stack: err.stack } : {}),
  });
};

export default errorMiddleware;
