export const isAllowedOrigin = (origin, { allowedOrigins = [], nodeEnv = process.env.NODE_ENV } = {}) => {
  if (!origin || allowedOrigins.includes(origin)) return true;
  if (nodeEnv === 'production') return false;

  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  } catch {
    return false;
  }
};

export const createCorsOriginCallback = (options) => (origin, callback) => {
  if (isAllowedOrigin(origin, options)) return callback(null, true);

  const error = new Error('Origin is not allowed by CORS');
  error.status = 403;
  return callback(error);
};