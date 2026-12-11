const buckets = new Map();

const cleanup = (now) => {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
};

export const createRateLimiter = ({ windowMs, max, message, countStatus }) => (req, res, next) => {
  const now = Date.now();
  if (buckets.size > 10000) cleanup(now);
  const key = `${req.ip}:${req.path}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 0, resetAt: now + windowMs });
  }
  const activeBucket = buckets.get(key);
  if (activeBucket.count >= max) {
    res.set('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
    return res.status(429).json({ success: false, message });
  }

  if (countStatus && typeof res.on === 'function') {
    res.on('finish', () => {
      if (res.statusCode === countStatus) activeBucket.count += 1;
    });
  } else {
    activeBucket.count += 1;
  }
  return next();
};

export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  countStatus: 401,
  message: 'Too many authentication attempts. Please try again later.',
});

export default { createRateLimiter, authRateLimiter };